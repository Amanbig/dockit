package podman

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"dockit/internal/procutil"
	"dockit/internal/runtime"
	"dockit/internal/runtime/engine"
	"github.com/moby/moby/client"
	"golang.org/x/crypto/ssh"
)

type podmanConnection struct {
	Name      string `json:"Name"`
	URI       string `json:"URI"`
	Identity  string `json:"Identity"`
	IsMachine bool   `json:"IsMachine"`
	Default   bool   `json:"Default"`
	ReadWrite bool   `json:"ReadWrite"`
}

var (
	sshConnCacheMu   sync.Mutex
	sshConnCached    *podmanConnection
	sshConnFetchedAt time.Time
)

const (
	sshConnCacheTTL        = 60 * time.Second
	sshConnFailRefreshWait = 10 * time.Second
)

func parseSSHURI(raw string) (user, addr, socketPath string, err error) {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return "", "", "", fmt.Errorf("invalid ssh URI %q: %w", raw, err)
	}
	if u.Scheme != "ssh" {
		return "", "", "", fmt.Errorf("unsupported scheme %q (expected ssh)", u.Scheme)
	}
	host := u.Hostname()
	if host == "" {
		return "", "", "", fmt.Errorf("missing host in ssh URI %q", raw)
	}
	port := u.Port()
	if port == "" {
		port = "22"
	}
	user = u.User.Username()
	if user == "" {
		user = "root"
	}
	socketPath = u.Path
	if socketPath == "" {
		return "", "", "", fmt.Errorf("missing remote socket path in ssh URI %q", raw)
	}
	return user, net.JoinHostPort(host, port), socketPath, nil
}

func isLoopbackAddr(addr string) bool {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		host = addr
	}
	if strings.EqualFold(host, "localhost") {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

func loadDefaultSSHConnection(ctx context.Context, forceRefresh bool) (*podmanConnection, error) {
	sshConnCacheMu.Lock()
	age := time.Since(sshConnFetchedAt)
	if sshConnCached != nil && !forceRefresh && age < sshConnCacheTTL {
		c := *sshConnCached
		sshConnCacheMu.Unlock()
		return &c, nil
	}
	if forceRefresh && !sshConnFetchedAt.IsZero() && age < sshConnFailRefreshWait {
		var c *podmanConnection
		if sshConnCached != nil {
			cp := *sshConnCached
			c = &cp
		}
		sshConnCacheMu.Unlock()
		if c != nil {
			return c, nil
		}
		return nil, fmt.Errorf("no podman ssh connection cached")
	}
	if sshConnCached == nil && !sshConnFetchedAt.IsZero() && age < sshConnFailRefreshWait {
		sshConnCacheMu.Unlock()
		return nil, fmt.Errorf("no podman ssh connection available")
	}
	sshConnCacheMu.Unlock()

	binPath, err := exec.LookPath("podman")
	if err != nil {
		return nil, fmt.Errorf("podman binary not found: %w", err)
	}

	cmdCtx, cancel := context.WithTimeout(ctx, 2500*time.Millisecond)
	defer cancel()
	cmd := exec.CommandContext(cmdCtx, binPath, "system", "connection", "list", "--format", "json")
	procutil.HideWindow(cmd)
	out, err := cmd.Output()
	if err != nil {
		sshConnCacheMu.Lock()
		sshConnFetchedAt = time.Now()
		sshConnCacheMu.Unlock()
		return nil, fmt.Errorf("failed to query podman system connections: %w", err)
	}

	var conns []podmanConnection
	if err := json.Unmarshal(out, &conns); err != nil {
		return nil, fmt.Errorf("failed to parse podman system connections: %w", err)
	}

	chosen := pickSSHConnection(conns)
	sshConnCacheMu.Lock()
	sshConnFetchedAt = time.Now()
	if chosen != nil {
		cp := *chosen
		sshConnCached = &cp
	} else {
		sshConnCached = nil
	}
	sshConnCacheMu.Unlock()

	if chosen == nil {
		return nil, fmt.Errorf("no ssh podman system connection found")
	}
	return chosen, nil
}

func pickSSHConnection(conns []podmanConnection) *podmanConnection {
	var fallback *podmanConnection
	for i := range conns {
		c := &conns[i]
		if !strings.HasPrefix(strings.ToLower(strings.TrimSpace(c.URI)), "ssh://") {
			continue
		}
		if c.Default {
			return c
		}
		if fallback == nil {
			fallback = c
		}
	}
	return fallback
}

func newSSHClient(ctx context.Context, conn *podmanConnection) (*Client, error) {
	if conn == nil {
		return nil, fmt.Errorf("nil ssh connection")
	}
	user, addr, socketPath, err := parseSSHURI(conn.URI)
	if err != nil {
		return nil, err
	}
	if !isLoopbackAddr(addr) {
		return nil, fmt.Errorf("refusing unverified non-loopback ssh host %q", addr)
	}

	identityPath := conn.Identity
	if identityPath == "" {
		if home, hErr := os.UserHomeDir(); hErr == nil {
			identityPath = filepath.Join(home, ".local", "share", "containers", "podman", "machine", "machine")
		}
	}
	keyBytes, err := os.ReadFile(identityPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read podman ssh identity key %q: %w", identityPath, err)
	}
	signer, err := ssh.ParsePrivateKey(keyBytes)
	if err != nil {
		return nil, fmt.Errorf("failed to parse podman ssh identity key: %w", err)
	}

	dialer := &net.Dialer{Timeout: 1500 * time.Millisecond}
	tcpConn, err := dialer.DialContext(ctx, "tcp", addr)
	if err != nil {
		return nil, fmt.Errorf("failed to reach podman ssh endpoint %s: %w", addr, err)
	}

	sshCfg := &ssh.ClientConfig{
		User:            user,
		Auth:            []ssh.AuthMethod{ssh.PublicKeys(signer)},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(), // Loopback Podman machine VM only (checked above)
		Timeout:         2 * time.Second,
	}

	sshConn, chans, reqs, err := ssh.NewClientConn(tcpConn, addr, sshCfg)
	if err != nil {
		_ = tcpConn.Close()
		return nil, fmt.Errorf("podman ssh handshake failed: %w", err)
	}
	sshClient := ssh.NewClient(sshConn, chans, reqs)

	httpClient := &http.Client{
		Transport: &http.Transport{
			DialContext: func(_ context.Context, _, _ string) (net.Conn, error) {
				return sshClient.Dial("unix", socketPath)
			},
			DisableKeepAlives: false,
		},
	}

	api, err := client.NewClientWithOpts(
		client.WithHost("http://localhost"),
		client.WithHTTPClient(httpClient),
		client.WithAPIVersionNegotiation(),
	)
	if err != nil {
		_ = sshClient.Close()
		return nil, fmt.Errorf("failed to create Podman SSH client: %w", err)
	}

	c := &Client{
		Engine: engine.New(api, runtime.TypePodman),
		cleanup: func() error {
			httpClient.CloseIdleConnections()
			return sshClient.Close()
		},
	}

	if err := c.Ping(ctx); err != nil {
		_ = c.Close()
		return nil, fmt.Errorf("failed to ping Podman daemon over ssh: %w", err)
	}
	return c, nil
}
