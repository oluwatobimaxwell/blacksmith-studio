package review

import (
	"bufio"
	"bytes"
	"errors"
	"net"
	"net/http"
	"strconv"
	"strings"
)

// holdLimit is how much of a page is held back looking for its head before it is sent on as it is, unchanged: a page
// is never held whole, so a large or streamed one costs no memory and no wait.
const holdLimit = 256 << 10

// writer puts the script in a page as soon as its head has gone by, then streams the rest; everything that is not a
// page passes straight on.
type writer struct {
	http.ResponseWriter
	review   *review
	isHead   bool
	decided  bool
	isPage   bool
	released bool
	status   int
	held     bytes.Buffer
}

func (w *writer) WriteHeader(status int) {
	if w.decided {
		return
	}
	// Early hints and the like come before the real answer, which is still to be decided.
	if status >= 100 && status < 200 && status != http.StatusSwitchingProtocols {
		w.ResponseWriter.WriteHeader(status)
		return
	}
	w.decided = true
	header := w.Header()
	Headers(header, w.review.origins, w.review.script)
	if w.isHead && isHTML(header) {
		header.Del("Content-Length")
	}
	w.isPage = !w.isHead && carriesPage(status, header)
	if !w.isPage {
		w.ResponseWriter.WriteHeader(status)
		return
	}
	w.status = status
	header.Del("Content-Length")
	weakenETag(header)
}

func (w *writer) Write(data []byte) (int, error) {
	if !w.decided {
		w.WriteHeader(http.StatusOK)
	}
	if !w.isPage || w.released {
		return w.ResponseWriter.Write(data)
	}
	w.held.Write(data)
	if at := headEnd(bytes.ToLower(w.held.Bytes())); at >= 0 {
		return len(data), w.release(splice(w.held.Bytes(), at, w.review.tag))
	}
	if w.held.Len() > holdLimit {
		return len(data), w.release(w.held.Bytes())
	}
	return len(data), nil
}

// release sends the headers and what was held, and lets the rest of the page stream after it.
func (w *writer) release(page []byte) error {
	w.released = true
	w.ResponseWriter.WriteHeader(w.status)
	_, err := w.ResponseWriter.Write(page)
	w.held.Reset()
	return err
}

// finish sends a short page whose head never came, with the script before its body ends or at its end.
func (w *writer) finish() {
	if !w.isPage || w.released {
		return
	}
	page := Inject(w.held.Bytes(), w.review.tag)
	w.Header().Set("Content-Length", strconv.Itoa(len(page)))
	_ = w.release(page)
}

// Flush passes on, except while a page's head is still being looked for.
func (w *writer) Flush() {
	if w.isPage && !w.released {
		return
	}
	if flusher, ok := w.ResponseWriter.(http.Flusher); ok {
		flusher.Flush()
	}
}

// Hijack lets websockets through.
func (w *writer) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	hijacker, ok := w.ResponseWriter.(http.Hijacker)
	if !ok {
		return nil, nil, errors.New("review: the connection cannot be taken over")
	}
	return hijacker.Hijack()
}

// Unwrap gives http.ResponseController the writer underneath.
func (w *writer) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

// carriesPage is whether the answer is a whole page, uncompressed, to put the script in: not a part of one asked for
// by range, not an empty answer.
func carriesPage(status int, header http.Header) bool {
	if status == http.StatusNoContent || status == http.StatusNotModified || status == http.StatusPartialContent {
		return false
	}
	return header.Get("Content-Encoding") == "" && isHTML(header)
}

func isHTML(header http.Header) bool {
	return strings.HasPrefix(strings.ToLower(strings.TrimSpace(header.Get("Content-Type"))), "text/html")
}

// weakenETag marks the page's tag weak: the bytes changed, though the page is the same page.
func weakenETag(header http.Header) {
	tag := header.Get("ETag")
	if tag != "" && !strings.HasPrefix(tag, "W/") {
		header.Set("ETag", "W/"+tag)
	}
}
