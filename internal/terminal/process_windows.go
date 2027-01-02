//go:build windows

package terminal

import (
	"os/exec"

	"dockit/internal/procutil"
)

func setSysProcAttr(cmd *exec.Cmd) {
	procutil.HideWindow(cmd)
}

func killProcessGroup(cmd *exec.Cmd) {
	if cmd != nil && cmd.Process != nil {
		_ = cmd.Process.Kill()
	}
}
