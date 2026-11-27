package netbird

import (
	"context"
	"io"
	"net"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"
)

func daemonTestServer(t *testing.T, handler http.Handler) string {
	t.Helper()
	file, err := os.CreateTemp("/tmp", "nb-json-")
	if err != nil {
		t.Fatal(err)
	}
	path := file.Name()
	if err := file.Close(); err != nil {
		t.Fatal(err)
	}
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
	listener, err := net.Listen("unix", path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = listener.Close(); _ = os.Remove(path) })
	go func() { _ = http.Serve(listener, handler) }()
	return path
}

func TestDaemonJSONClientUsesPrivateStatusRPC(t *testing.T) {
	socket := daemonTestServer(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/daemon.DaemonService/Status" {
			t.Fatalf("unexpected request: %s %s", r.Method, r.URL.Path)
		}
		body, _ := io.ReadAll(r.Body)
		if !strings.Contains(string(body), "getFullPeerStatus") {
			t.Fatalf("missing fixed status request: %s", body)
		}
		_, _ = w.Write([]byte(`{"status":"Connected","fullStatus":{"managementState":{"connected":true},"signalState":{"connected":true},"localPeerState":{"IP":"100.64.0.1","pubKey":"local","fqdn":"nas"},"peers":[{"pubKey":"peer","IP":"100.64.0.2","connStatus":"Connected","fqdn":"peer.example"}]}}`))
	}))
	client, err := NewDaemonJSONClient("unix://"+socket, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	status := client.Status(context.Background())
	if !status.Connected || status.State != "Connected" {
		t.Fatalf("unexpected status: %#v", status)
	}
	raw, err := client.StatusJSON(context.Background())
	if err != nil || !strings.Contains(string(raw), `"netbirdIp":"100.64.0.1"`) {
		t.Fatalf("unexpected normalized status: %s, %v", raw, err)
	}
}

func TestWaitSSOAllowsUserAuthorizationBeyondCommandTimeout(t *testing.T) {
	socket := daemonTestServer(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/WaitSSOLogin") {
			time.Sleep(100 * time.Millisecond)
		}
		_, _ = w.Write([]byte(`{}`))
	}))
	client, err := NewDaemonJSONClient("unix://"+socket, 30*time.Millisecond)
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	if err := client.WaitSSO(ctx, "code"); err != nil {
		t.Fatalf("authorization should outlast ordinary command timeout: %v", err)
	}
}

func TestBeginSSOAllowsExistingManagementURL(t *testing.T) {
	socket := daemonTestServer(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasSuffix(r.URL.Path, "/Login") {
			t.Errorf("unexpected request: %s", r.URL.Path)
		}
		_, _ = w.Write([]byte(`{"needsSSOLogin":true,"userCode":"code","verificationURIComplete":"https://example.com/login"}`))
	}))
	client, err := NewDaemonJSONClient("unix://"+socket, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.BeginSSO(context.Background(), ""); err != nil {
		t.Fatalf("SSO should use existing management URL: %v", err)
	}
}

func TestConnectStopsWhenLoginRequiresSSO(t *testing.T) {
	calledUp := false
	socket := daemonTestServer(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/Up") {
			calledUp = true
		}
		_, _ = w.Write([]byte(`{"needsSSOLogin":true}`))
	}))
	client, err := NewDaemonJSONClient("unix://"+socket, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	if err := client.Connect(context.Background(), ConnectOptions{ManagementURL: "https://example.com"}); err == nil {
		t.Fatal("expected SSO required error")
	}
	if calledUp {
		t.Fatal("Up must not run before SSO completes")
	}
}

func TestProfilesOfficialJSONAndProtoFieldNames(t *testing.T) {
	for _, field := range []string{"isActive", "is_active"} {
		t.Run(field, func(t *testing.T) {
			socket := daemonTestServer(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				switch r.URL.Path {
				case "/daemon.DaemonService/ListProfiles":
					_, _ = io.WriteString(w, `{"profiles":[{"id":"abc123","name":"work","`+field+`":true},{"id":"default","name":"renamed"}]}`)
				case "/daemon.DaemonService/Status":
					_, _ = io.WriteString(w, `{"fullStatus":{"managementState":{"connected":true}}}`)
				default:
					t.Errorf("unexpected RPC: %s", r.URL.Path)
				}
			}))
			client, err := NewDaemonJSONClient("unix://"+socket, time.Second)
			if err != nil {
				t.Fatal(err)
			}
			profiles, err := client.Profiles(context.Background())
			if err != nil || len(profiles) != 2 || !profiles[0].Active || !profiles[0].Connected || !profiles[1].Default {
				t.Fatalf("profiles = %#v, error = %v", profiles, err)
			}
		})
	}
}

func TestDaemonJSONClientRejectsNonUnixAddress(t *testing.T) {
	if _, err := NewDaemonJSONClient("tcp://127.0.0.1:8080", time.Second); err == nil {
		t.Fatal("TCP daemon gateway must not be accepted")
	}
}
