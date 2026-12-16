package review

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

var origins = []string{"https://team.example.com"}

const script = "https://team.example.com/snip.js"

const tag = `<script src="https://team.example.com/snip.js" data-allow-origin="https://team.example.com" async></script>`

func serve(t *testing.T, handler http.HandlerFunc, request *http.Request) *httptest.ResponseRecorder {
	t.Helper()
	middleware, err := New(context.Background(), handler, &Config{Script: script, Origins: origins}, "review")
	if err != nil {
		t.Fatal(err)
	}
	recorder := httptest.NewRecorder()
	middleware.ServeHTTP(recorder, request)
	return recorder
}

func page(method string) *http.Request {
	request := httptest.NewRequest(method, "https://s1.preview.example.com/", nil)
	request.Header.Set("Accept", "text/html,application/xhtml+xml")
	request.Header.Set("Accept-Encoding", "gzip")
	return request
}

func asset() *http.Request {
	request := httptest.NewRequest(http.MethodGet, "https://s1.preview.example.com/app.js", nil)
	request.Header.Set("Accept", "*/*")
	request.Header.Set("Accept-Encoding", "gzip")
	return request
}

func TestShouldPutTheScriptFirstInThePagesHeadAskingForItUncompressed(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Accept-Encoding") != "" {
			t.Error("a page should be asked for uncompressed")
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Length", "52")
		w.Header().Set("ETag", `"v1"`)
		_, _ = w.Write([]byte(`<html><head><title>Shop</title></head><body></body></html>`))
	}, page(http.MethodGet))

	if body := got.Body.String(); body != `<html><head>`+tag+`<title>Shop</title></head><body></body></html>` {
		t.Fatalf("got %s", body)
	}
	if got.Header().Get("Content-Length") != "" {
		t.Error("a rewritten page should not keep its old length")
	}
	if got.Header().Get("ETag") != `W/"v1"` {
		t.Errorf("etag %q", got.Header().Get("ETag"))
	}
}

func TestShouldStreamThePageOnceItsHeadHasGoneBy(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html")
		_, _ = w.Write([]byte(`<html><hea`))
		_, _ = w.Write([]byte(`d lang="en">`))
		w.(http.Flusher).Flush()
		_, _ = w.Write([]byte(`<body>streamed</body></html>`))
	}, page(http.MethodGet))

	if body := got.Body.String(); body != `<html><head lang="en">`+tag+`<body>streamed</body></html>` {
		t.Fatalf("got %s", body)
	}
}

func TestShouldSendALargePageWithNoHeadOnUnchanged(t *testing.T) {
	large := strings.Repeat("x", holdLimit+10)
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html")
		_, _ = w.Write([]byte(large))
		_, _ = w.Write([]byte(`<head>`))
	}, page(http.MethodGet))

	if got.Body.String() != large+`<head>` {
		t.Fatal("a page past the limit should go on as it is")
	}
}

func TestShouldLeaveAssetsCompressedAndUnchanged(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Accept-Encoding") != "gzip" {
			t.Error("an asset should keep its compression")
		}
		w.Header().Set("Content-Type", "application/javascript")
		_, _ = w.Write([]byte(`document.write("<head>")`))
	}, asset())

	if got.Body.String() != `document.write("<head>")` {
		t.Fatalf("got %s", got.Body.String())
	}
}

func TestShouldLeaveACompressedOrPartialPageAlone(t *testing.T) {
	for _, header := range []struct {
		key, value string
		status     int
	}{
		{"Content-Encoding", "gzip", http.StatusOK},
		{"Content-Range", "bytes 0-5/100", http.StatusPartialContent},
	} {
		got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("Content-Type", "text/html")
			w.Header().Set(header.key, header.value)
			w.WriteHeader(header.status)
			_, _ = w.Write([]byte(`<head>`))
		}, page(http.MethodGet))

		if got.Body.String() != `<head>` {
			t.Errorf("%s: got %s", header.key, got.Body.String())
		}
	}
}

func TestShouldLetTheStudioFrameThePageAndKeepItsSignIn(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'")
		w.Header().Add("Set-Cookie", "session=abc; Path=/; HttpOnly; SameSite=Lax")
		w.WriteHeader(http.StatusNoContent)
	}, page(http.MethodGet))

	if got.Header().Get("X-Frame-Options") != "" {
		t.Error("X-Frame-Options should go")
	}
	if policy := got.Header().Get("Content-Security-Policy"); policy != "default-src 'self' https://team.example.com; frame-ancestors 'self' https://team.example.com" {
		t.Errorf("policy %q", policy)
	}
	if cookie := got.Header().Get("Set-Cookie"); cookie != "session=abc; Path=/; HttpOnly; SameSite=None; Secure; Partitioned" {
		t.Errorf("cookie %q", cookie)
	}
}

func TestShouldLetOnlyTheStudioFrameAPageWithNoPolicyOfItsOwn(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("X-Frame-Options", "SAMEORIGIN")
		w.WriteHeader(http.StatusNoContent)
	}, page(http.MethodGet))

	if policy := got.Header().Get("Content-Security-Policy"); policy != "frame-ancestors 'self' https://team.example.com" {
		t.Errorf("policy %q", policy)
	}
}

func TestShouldAddTheStudioToAPolicyThatSaidNothingOfFrames(t *testing.T) {
	if policy := Policy("img-src *", origins, script); policy != "img-src *; frame-ancestors 'self' https://team.example.com" {
		t.Errorf("policy %q", policy)
	}
}

func TestShouldAddTheScriptToScriptSourcesOnlyOnce(t *testing.T) {
	policy := Policy("script-src 'self' https://team.example.com; script-src-elem 'none'", origins, "https://team.example.com")
	if policy != "script-src 'self' https://team.example.com; script-src-elem https://team.example.com; frame-ancestors 'self' https://team.example.com" {
		t.Errorf("policy %q", policy)
	}
}

func TestShouldPassEarlyHintsOnAndStillRewriteThePage(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusEarlyHints)
		w.Header().Set("Content-Type", "text/html")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`<head></head>`))
	}, page(http.MethodGet))

	if got.Body.String() != `<head>`+tag+`</head>` {
		t.Fatalf("got %s", got.Body.String())
	}
}

func TestShouldPutTheScriptBeforeTheBodyEndsWithoutAHead(t *testing.T) {
	if body := string(Inject([]byte(`<header>Shop</header><body>x</body>`), []byte(`<s>`))); body != `<header>Shop</header><body>x<s></body>` {
		t.Errorf("page %q", body)
	}
}

func TestShouldSendNoBodyOrOldLengthForAHead(t *testing.T) {
	got := serve(t, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html")
		w.Header().Set("Content-Length", "100")
		w.WriteHeader(http.StatusOK)
	}, page(http.MethodHead))

	if got.Body.Len() != 0 || got.Header().Get("Content-Length") != "" {
		t.Errorf("body %q, length %q", got.Body.String(), got.Header().Get("Content-Length"))
	}
}

func TestShouldRefuseToRunWithoutAScriptOrStudio(t *testing.T) {
	if _, err := New(context.Background(), http.NotFoundHandler(), &Config{}, "review"); err == nil {
		t.Error("an empty configuration should be refused")
	}
}
