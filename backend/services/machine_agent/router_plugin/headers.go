package review

import (
	"net/http"
	"strings"
)

// Headers lets the studio frame the page and load its script there, and keeps the page's sign-in inside the frame:
// X-Frame-Options goes, the policy's frame-ancestors names the studio, its script sources the script's origin, and
// each cookie is sent from a frame, kept apart for that studio.
func Headers(header http.Header, origins []string, script string) {
	header.Del("X-Frame-Options")
	enforced := header.Values("Content-Security-Policy")
	header.Del("Content-Security-Policy")
	if len(enforced) == 0 {
		// With X-Frame-Options gone, a page with no policy of its own still may be framed by the studio alone.
		header.Set("Content-Security-Policy", ancestors(origins))
	}
	for _, value := range enforced {
		header.Add("Content-Security-Policy", Policy(value, origins, script))
	}
	reported := header.Values("Content-Security-Policy-Report-Only")
	header.Del("Content-Security-Policy-Report-Only")
	for _, value := range reported {
		header.Add("Content-Security-Policy-Report-Only", Policy(value, origins, script))
	}
	cookies := header.Values("Set-Cookie")
	if len(cookies) > 0 {
		header.Del("Set-Cookie")
		for _, cookie := range cookies {
			header.Add("Set-Cookie", Cookie(cookie))
		}
	}
}

// Policy is a Content-Security-Policy that lets the studio, and only the studio, frame the page, and the script load
// in it.
func Policy(value string, origins []string, script string) string {
	directives := []string{}
	hasScript, hasAncestors := false, false
	for _, part := range strings.Split(value, ";") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		name := strings.ToLower(strings.Fields(part)[0])
		switch name {
		case "frame-ancestors":
			hasAncestors = true
			part = ancestors(origins)
		case "script-src", "script-src-elem":
			hasScript = true
			part = widen(part, script)
		}
		directives = append(directives, part)
	}
	if !hasScript && script != "" {
		for index, part := range directives {
			if strings.ToLower(strings.Fields(part)[0]) == "default-src" {
				directives[index] = widen(part, script)
			}
		}
	}
	if !hasAncestors {
		directives = append(directives, ancestors(origins))
	}
	return strings.Join(directives, "; ")
}

// ancestors is the directive that lets the page frame itself and the studio frame it, and nothing else.
func ancestors(origins []string) string {
	return "frame-ancestors 'self' " + strings.Join(origins, " ")
}

// widen adds a source to a directive, unless it allows nothing at all or already allows it.
func widen(directive, source string) string {
	fields := strings.Fields(directive)
	for _, field := range fields[1:] {
		if field == source || field == "*" {
			return directive
		}
	}
	if len(fields) == 2 && fields[1] == "'none'" {
		return fields[0] + " " + source
	}
	return directive + " " + source
}

// Cookie is a Set-Cookie value sent from inside the studio's frame: SameSite=None, Secure and Partitioned, so the
// page's sign-in works there and is kept apart from the same site opened on its own.
func Cookie(value string) string {
	parts := strings.Split(value, ";")
	kept := []string{strings.TrimSpace(parts[0])}
	for _, part := range parts[1:] {
		attribute := strings.ToLower(strings.TrimSpace(part))
		if strings.HasPrefix(attribute, "samesite") || attribute == "secure" || attribute == "partitioned" {
			continue
		}
		kept = append(kept, strings.TrimSpace(part))
	}
	return strings.Join(append(kept, "SameSite=None", "Secure", "Partitioned"), "; ")
}
