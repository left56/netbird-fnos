package netbird

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestMigrateLegacyWrapperSettingsDoesNotMoveNetBirdProfiles(t *testing.T) {
	root := t.TempDir()
	legacy := filepath.Join(root, "netbird", "profiles")
	if err := os.MkdirAll(legacy, 0700); err != nil {
		t.Fatal(err)
	}
	wrapper := []byte(`{"name":"work","interfacePort":0,"setupKeyConfigured":false}`)
	daemon := []byte(`{"Name":"other","PrivateKey":"private"}`)
	for name, data := range map[string][]byte{"abc.json": wrapper, "other.json": daemon} {
		if err := os.WriteFile(filepath.Join(legacy, name), data, 0600); err != nil {
			t.Fatal(err)
		}
	}
	// NetBird scans JSON files in this legacy-user directory as profiles.
	before, err := os.ReadDir(legacy)
	if err != nil || len(before) != 2 {
		t.Fatalf("legacy scan before migration: %v, %v", before, err)
	}
	store := NewProfileConfigStore(root)
	if err := store.MigrateLegacySettings(root); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(legacy, "abc.json")); !os.IsNotExist(err) {
		t.Fatalf("wrapper file remains: %v", err)
	}
	if data, err := os.ReadFile(filepath.Join(store.root, "abc.json")); err != nil || string(data) != string(wrapper) {
		t.Fatalf("migrated file: %s, %v", data, err)
	}
	if data, err := os.ReadFile(filepath.Join(legacy, "other.json")); err != nil || string(data) != string(daemon) {
		t.Fatalf("NetBird file changed: %s, %v", data, err)
	}
}

func TestMigrateLegacySettingsPreservesConflicts(t *testing.T) {
	root := t.TempDir()
	legacy := filepath.Join(root, "netbird", "profiles")
	store := NewProfileConfigStore(root)
	for _, dir := range []string{legacy, store.root} {
		if err := os.MkdirAll(dir, 0700); err != nil {
			t.Fatal(err)
		}
	}
	old := []byte(`{"name":"old","interfacePort":0,"setupKeyConfigured":false}`)
	current := []byte(`{"name":"current"}`)
	if err := os.WriteFile(filepath.Join(legacy, "abc.json"), old, 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(store.root, "abc.json"), current, 0600); err != nil {
		t.Fatal(err)
	}
	if err := store.MigrateLegacySettings(root); err == nil {
		t.Fatal("expected conflict")
	}
	for path, want := range map[string][]byte{filepath.Join(legacy, "abc.json"): old, filepath.Join(store.root, "abc.json"): current} {
		got, err := os.ReadFile(path)
		if err != nil || string(got) != string(want) {
			t.Fatalf("%s changed: %s, %v", path, got, err)
		}
	}
}

func TestProfileConfigPreservesUnknownAndHidesSecrets(t *testing.T) {
	root := t.TempDir()
	s := NewProfileConfigStore(root)
	if e := os.MkdirAll(s.root, 0700); e != nil {
		t.Fatal(e)
	}
	raw := map[string]any{"name": "default", "futureField": "kept", "setupKeyConfigured": true, "presharedKeyConfigured": true}
	b, _ := json.Marshal(raw)
	if e := os.WriteFile(filepath.Join(s.root, "default.json"), b, 0600); e != nil {
		t.Fatal(e)
	}
	v, e := s.Get("default")
	if e != nil || !v.SetupKeyConfigured || !v.PresharedKeyConfigured {
		t.Fatal("sensitive state not read")
	}
	v.Name = "work"
	if e = s.Put("default", v); e != nil {
		t.Fatal(e)
	}
	after, _ := os.ReadFile(filepath.Join(s.root, "default.json"))
	var result map[string]any
	_ = json.Unmarshal(after, &result)
	if result["futureField"] != "kept" {
		t.Fatal("unknown field lost")
	}
}
