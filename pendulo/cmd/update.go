package cmd

import (
	"fmt"
	"io"
	"net/http"
	"os"
)

type UpdateArgs struct {
	DownloadURL string
	BinaryPath  string
}

func Update(args UpdateArgs) error {
	resp, err := http.Get(args.DownloadURL)
	if err != nil {
		return fmt.Errorf("downloading update: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("download failed: HTTP %d", resp.StatusCode)
	}

	tmp, err := os.CreateTemp("", "pendulo-update-*")
	if err != nil {
		return fmt.Errorf("creating temp file: %w", err)
	}
	defer os.Remove(tmp.Name())

	if _, err := io.Copy(tmp, resp.Body); err != nil {
		tmp.Close()
		return fmt.Errorf("writing download: %w", err)
	}
	tmp.Close()

	if err := os.Chmod(tmp.Name(), 0o755); err != nil {
		return fmt.Errorf("setting permissions: %w", err)
	}

	if err := os.Rename(tmp.Name(), args.BinaryPath); err != nil {
		return fmt.Errorf("replacing binary: %w", err)
	}

	return nil
}
