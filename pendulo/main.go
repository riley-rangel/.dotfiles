package main

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"

	"github.com/riley-rangel/pendulo/cmd"
)

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	penduloDir, err := defaultPenduloDir()
	if err != nil {
		fatalf("error: %v\n", err)
	}

	switch os.Args[1] {
	case "sync":
		runSync(os.Args[2:], penduloDir)
	case "status":
		runStatus(penduloDir)
	case "update":
		runUpdate()
	default:
		fmt.Fprintf(os.Stderr, "unknown command: %s\n", os.Args[1])
		printUsage()
		os.Exit(1)
	}
}

func runSync(args []string, penduloDir string) {
	syncArgs := cmd.SyncArgs{PenduloDir: penduloDir}

	for _, arg := range args {
		switch arg {
		case "--down":
			syncArgs.Down = true
		case "--up":
			syncArgs.Up = true
		case "--status":
			status, err := cmd.SyncStatus(syncArgs)
			if err != nil {
				fatalf("error: %v\n", err)
			}
			if status.Ahead == 0 && status.Behind == 0 && !status.Dirty {
				fmt.Println("up to date")
			} else {
				fmt.Printf("ahead: %d  behind: %d  dirty: %v\n", status.Ahead, status.Behind, status.Dirty)
			}
			return
		default:
			if syncArgs.URL != "" {
				fatalf("unexpected argument: %s\n", arg)
			}
			syncArgs.URL = arg
		}
	}

	if err := cmd.Sync(syncArgs); err != nil {
		fatalf("error: %v\n", err)
	}
}

func runUpdate() {
	self, err := os.Executable()
	if err != nil {
		fatalf("error: %v\n", err)
	}

	url := fmt.Sprintf(
		"https://github.com/riley-rangel/.dotfiles/releases/latest/download/pendulo-%s-%s",
		runtime.GOOS, runtime.GOARCH,
	)

	if err := cmd.Update(cmd.UpdateArgs{DownloadURL: url, BinaryPath: self}); err != nil {
		fatalf("error: %v\n", err)
	}
	fmt.Println("pendulo updated successfully")
}

func runStatus(penduloDir string) {
	info, err := cmd.Status(penduloDir)
	if err != nil {
		fatalf("error: %v\n", err)
	}
	fmt.Print(info)
}

func defaultPenduloDir() (string, error) {
	if dir := os.Getenv("PENDULO_HOME"); dir != "" {
		return dir, nil
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".pendulo"), nil
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, format, args...)
	os.Exit(1)
}

func printUsage() {
	fmt.Println("usage: pendulo <command> [args]")
	fmt.Println()
	fmt.Println("commands:")
	fmt.Println("  sync [<url>] [--down|--up|--status]")
	fmt.Println("  status")
	fmt.Println("  update")
}
