package symlink

import (
	"fmt"
	"os"
	"path/filepath"
)

// Apply creates a symlink at dst pointing to src.
// It is idempotent if the symlink already points to src.
// Returns an error if dst exists and is not a symlink to src.
func Apply(src, dst string) error {
	info, err := os.Lstat(dst)
	if err == nil {
		if info.Mode()&os.ModeSymlink == 0 {
			return fmt.Errorf("%s already exists and is not a symlink", dst)
		}
		target, err := os.Readlink(dst)
		if err != nil {
			return err
		}
		if target == src {
			return nil
		}
		return fmt.Errorf("%s is a symlink to %q, expected %q", dst, target, src)
	}

	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return err
	}

	return os.Symlink(src, dst)
}

// Verify reports whether dst is a symlink pointing to src.
func Verify(src, dst string) bool {
	target, err := os.Readlink(dst)
	if err != nil {
		return false
	}
	return target == src
}
