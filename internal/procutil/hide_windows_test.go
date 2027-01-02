//go:build windows

package procutil

import (
	"os/exec"
	"syscall"
	"testing"
)

func TestHideWindow(t *testing.T) {
	// Must not panic on nil.
	HideWindow(nil)

	cmd := exec.Command("cmd.exe", "/c", "echo", "ok")
	HideWindow(cmd)
	if cmd.SysProcAttr == nil {
		t.Fatal("expected SysProcAttr to be initialized")
	}
	if !cmd.SysProcAttr.HideWindow {
		t.Error("expected HideWindow to be true")
	}
	if cmd.SysProcAttr.CreationFlags&createNoWindow == 0 {
		t.Errorf("expected CREATE_NO_WINDOW (0x%x) to be set, got 0x%x", createNoWindow, cmd.SysProcAttr.CreationFlags)
	}

	// Preserve existing CreationFlags.
	const existingFlag = 0x00000200
	cmd2 := exec.Command("cmd.exe", "/c", "echo", "ok")
	cmd2.SysProcAttr = &syscall.SysProcAttr{CreationFlags: existingFlag}
	HideWindow(cmd2)
	if cmd2.SysProcAttr.CreationFlags&existingFlag == 0 {
		t.Errorf("expected existing flag 0x%x to be preserved, got 0x%x", existingFlag, cmd2.SysProcAttr.CreationFlags)
	}
	if cmd2.SysProcAttr.CreationFlags&createNoWindow == 0 {
		t.Errorf("expected CREATE_NO_WINDOW to be set alongside existing flags, got 0x%x", cmd2.SysProcAttr.CreationFlags)
	}
}
