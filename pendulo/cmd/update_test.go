package cmd_test

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"github.com/riley-rangel/pendulo/cmd"
)

func TestUpdate_ReplacesBinary(t *testing.T) {
	newBinary := []byte("#!/bin/sh\necho new")

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/octet-stream")
		w.Write(newBinary)
	}))
	defer srv.Close()

	// write a fake "current binary" to replace
	dir := t.TempDir()
	current := filepath.Join(dir, "pendulo")
	if err := os.WriteFile(current, []byte("#!/bin/sh\necho old"), 0o755); err != nil {
		t.Fatal(err)
	}

	if err := cmd.Update(cmd.UpdateArgs{
		DownloadURL: srv.URL + "/pendulo",
		BinaryPath:  current,
	}); err != nil {
		t.Fatalf("Update: %v", err)
	}

	got, err := os.ReadFile(current)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != string(newBinary) {
		t.Errorf("expected replaced binary content, got %q", got)
	}
}

func TestUpdate_BinaryIsExecutable(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("#!/bin/sh\necho updated"))
	}))
	defer srv.Close()

	dir := t.TempDir()
	current := filepath.Join(dir, "pendulo")
	if err := os.WriteFile(current, []byte("old"), 0o755); err != nil {
		t.Fatal(err)
	}

	if err := cmd.Update(cmd.UpdateArgs{
		DownloadURL: srv.URL + "/pendulo",
		BinaryPath:  current,
	}); err != nil {
		t.Fatalf("Update: %v", err)
	}

	info, err := os.Stat(current)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode()&0o111 == 0 {
		t.Error("expected updated binary to be executable")
	}
}

func TestUpdate_ErrorOnBadURL(t *testing.T) {
	dir := t.TempDir()
	current := filepath.Join(dir, "pendulo")
	if err := os.WriteFile(current, []byte("old"), 0o755); err != nil {
		t.Fatal(err)
	}

	err := cmd.Update(cmd.UpdateArgs{
		DownloadURL: "http://127.0.0.1:0/nonexistent",
		BinaryPath:  current,
	})
	if err == nil {
		t.Fatal("expected error for bad URL, got nil")
	}
}
