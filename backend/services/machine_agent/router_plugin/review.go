// Package review lets the studio review a feature environment in a frame: the page loads the studio's snip script,
// may be framed by the studio, and keeps its sign-in there. Only ever on feature environments, never production.
package review

import (
	"context"
	"errors"
	"fmt"
	"html"
	"net/http"
	"strings"
)

// Config is what the router's labels give the middleware.
type Config struct {
	// Script is the snip script's address.
	Script string `json:"script,omitempty"`
	// Origins are the studio's origins, which may frame the page and talk to the script.
	Origins []string `json:"origins,omitempty"`
}

// CreateConfig is the empty configuration Traefik fills from the labels.
func CreateConfig() *Config {
	return &Config{}
}

type review struct {
	next    http.Handler
	tag     []byte
	origins []string
	script  string
}

// New makes the middleware; it refuses a configuration with no script or no studio.
func New(_ context.Context, next http.Handler, config *Config, _ string) (http.Handler, error) {
	if config.Script == "" || len(config.Origins) == 0 {
		return nil, errors.New("review: a script and at least one origin are needed")
	}
	return &review{
		next:    next,
		tag:     []byte(Tag(config.Script, config.Origins)),
		origins: config.Origins,
		script:  OriginOf(config.Script),
	}, nil
}

func (r *review) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	// A page is rewritten, so it has to come back uncompressed; everything else keeps its compression.
	if IsNavigation(req) {
		req.Header.Del("Accept-Encoding")
	}
	out := &writer{ResponseWriter: w, review: r, isHead: req.Method == http.MethodHead}
	r.next.ServeHTTP(out, req)
	out.finish()
}

// IsNavigation is whether the request is for a page: a document or frame being opened, or anything asking for HTML.
func IsNavigation(req *http.Request) bool {
	switch req.Header.Get("Sec-Fetch-Dest") {
	case "document", "iframe", "frame":
		return true
	}
	return strings.Contains(strings.ToLower(req.Header.Get("Accept")), "text/html")
}

// Tag is the script line put in each page.
func Tag(script string, origins []string) string {
	return fmt.Sprintf(`<script src="%s" data-allow-origin="%s" async></script>`, html.EscapeString(script), html.EscapeString(strings.Join(origins, " ")))
}

// OriginOf is the scheme and host of an address.
func OriginOf(address string) string {
	scheme, rest, found := strings.Cut(address, "://")
	if !found {
		return ""
	}
	host, _, _ := strings.Cut(rest, "/")
	return scheme + "://" + host
}
