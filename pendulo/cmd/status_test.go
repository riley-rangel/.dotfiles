package cmd_test

import (
	"strings"
	"testing"

	"github.com/riley-rangel/pendulo/cmd"
)

func TestStatus_NotConfigured(t *testing.T) {
	penduloDir := t.TempDir()
	_, err := cmd.Status(penduloDir)
	if err == nil {
		t.Fatal("expected error when not configured, got nil")
	}
}

func TestStatus_ShowsRepoURL(t *testing.T) {
	penduloDir, _, _ := makeInitializedPendulo(t)

	info, err := cmd.Status(penduloDir)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}
	if !strings.Contains(info, "remote.git") {
		t.Errorf("expected repo URL in status output, got: %s", info)
	}
}

func TestStatus_ShowsSymlinks(t *testing.T) {
	penduloDir, _, _ := makeInitializedPendulo(t)

	info, err := cmd.Status(penduloDir)
	if err != nil {
		t.Fatalf("Status: %v", err)
	}
	if !strings.Contains(info, ".zshrc") {
		t.Errorf("expected symlink info in status output, got: %s", info)
	}
}
