package podman

import (
	"context"
	"testing"
	"time"
)

func TestParseSSHURI(t *testing.T) {
	user, addr, sock, err := parseSSHURI("ssh://root@127.0.0.1:53955/run/podman/podman.sock")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if user != "root" || addr != "127.0.0.1:53955" || sock != "/run/podman/podman.sock" {
		t.Fatalf("unexpected parse result: user=%q addr=%q sock=%q", user, addr, sock)
	}

	if _, _, _, err := parseSSHURI("unix:///run/podman/podman.sock"); err == nil {
		t.Fatal("expected error for non-ssh scheme")
	}
	if _, _, _, err := parseSSHURI("ssh://127.0.0.1:22"); err == nil {
		t.Fatal("expected error for missing socket path")
	}
}

func TestIsLoopbackAddr(t *testing.T) {
	cases := []struct {
		addr string
		want bool
	}{
		{"127.0.0.1:53955", true},
		{"localhost:22", true},
		{"[::1]:53955", true},
		{"192.168.1.10:22", false},
		{"example.com:22", false},
	}
	for _, tc := range cases {
		if got := isLoopbackAddr(tc.addr); got != tc.want {
			t.Errorf("isLoopbackAddr(%q) = %v, want %v", tc.addr, got, tc.want)
		}
	}
}

func TestPickSSHConnection(t *testing.T) {
	conns := []podmanConnection{
		{Name: "user", URI: "ssh://user@127.0.0.1:53955/run/user/1000/podman/podman.sock", Default: false},
		{Name: "root", URI: "ssh://root@127.0.0.1:53955/run/podman/podman.sock", Default: true},
	}
	got := pickSSHConnection(conns)
	if got == nil || got.Name != "root" {
		t.Fatalf("expected default root connection, got %+v", got)
	}
}

func TestLiveNewClientDiskUsage(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	c, err := NewClient(ctx)
	if err != nil {
		t.Skipf("Podman not reachable in this environment: %v", err)
	}
	defer c.Close()

	usage, err := c.GetDiskUsage(ctx)
	if err != nil {
		t.Fatalf("GetDiskUsage failed over active Podman connection: %v", err)
	}
	t.Logf("Connected to Podman! TotalSpace=%d Reclaimable=%d", usage.TotalSpace, usage.TotalReclaimable)
}
