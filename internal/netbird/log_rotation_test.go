package netbird

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/DeRuina/timberjack"
)

// NetBird 0.83.2 configures timberjack with its default FileMode. Verify the
// real rotator keeps the readable mode of the pre-created daemon log.
func TestDaemonLogRotationPreservesReadableMode(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "daemon.log")
	if err := os.WriteFile(path, []byte("before rotation\n"), 0640); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(path, 0640); err != nil {
		t.Fatal(err)
	}
	logger := &timberjack.Logger{Filename: path, MaxSize: 1}
	defer logger.Close()
	if _, err := logger.Write([]byte("before\n")); err != nil {
		t.Fatal(err)
	}
	if err := logger.Rotate(); err != nil {
		t.Fatal(err)
	}
	if _, err := logger.Write([]byte("after rotation\n")); err != nil {
		t.Fatal(err)
	}
	info, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	if got := info.Mode().Perm(); got != 0640 {
		t.Fatalf("rotated log permissions = %04o, want 0640", got)
	}
	data, err := os.ReadFile(path)
	if err != nil || string(data) != "after rotation\n" {
		t.Fatalf("read rotated log = %q, %v", data, err)
	}
}
