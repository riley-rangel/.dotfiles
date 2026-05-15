package symlink_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/internal/symlink"
)

func TestApply_CreatesSymlink(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	dst := filepath.Join(dir, "link.txt")

	if err := os.WriteFile(src, []byte("content"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := symlink.Apply(src, dst); err != nil {
		t.Fatalf("Apply: %v", err)
	}

	target, err := os.Readlink(dst)
	if err != nil {
		t.Fatalf("Readlink: %v", err)
	}
	if target != src {
		t.Errorf("expected link target %q, got %q", src, target)
	}
}

func TestApply_CreatesParentDirectories(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	dst := filepath.Join(dir, "a", "b", "c", "link.txt")

	if err := os.WriteFile(src, []byte("content"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := symlink.Apply(src, dst); err != nil {
		t.Fatalf("Apply: %v", err)
	}

	if _, err := os.Lstat(dst); err != nil {
		t.Errorf("expected symlink at %s: %v", dst, err)
	}
}

func TestApply_Idempotent(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	dst := filepath.Join(dir, "link.txt")

	if err := os.WriteFile(src, []byte("content"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := symlink.Apply(src, dst); err != nil {
		t.Fatalf("first Apply: %v", err)
	}
	if err := symlink.Apply(src, dst); err != nil {
		t.Fatalf("second Apply (idempotent): %v", err)
	}
}

func TestApply_ErrorIfDstExistsAsFile(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	dst := filepath.Join(dir, "existing.txt")

	if err := os.WriteFile(src, []byte("src"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(dst, []byte("existing"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := symlink.Apply(src, dst); err == nil {
		t.Fatal("expected error when dst exists as a regular file, got nil")
	}
}

func TestVerify_CorrectLink(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	dst := filepath.Join(dir, "link.txt")

	if err := os.WriteFile(src, []byte("content"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(src, dst); err != nil {
		t.Fatal(err)
	}

	if !symlink.Verify(src, dst) {
		t.Error("expected Verify to return true for correct symlink")
	}
}

func TestVerify_MissingLink(t *testing.T) {
	dir := t.TempDir()
	if symlink.Verify(filepath.Join(dir, "src"), filepath.Join(dir, "dst")) {
		t.Error("expected Verify to return false for missing symlink")
	}
}

func TestVerify_WrongTarget(t *testing.T) {
	dir := t.TempDir()
	src := filepath.Join(dir, "source.txt")
	other := filepath.Join(dir, "other.txt")
	dst := filepath.Join(dir, "link.txt")

	if err := os.WriteFile(src, []byte("src"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(other, []byte("other"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(other, dst); err != nil {
		t.Fatal(err)
	}

	if symlink.Verify(src, dst) {
		t.Error("expected Verify to return false when link points to wrong target")
	}
}
