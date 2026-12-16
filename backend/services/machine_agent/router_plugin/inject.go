package review

import "bytes"

// Inject puts the tag in a page: first thing in its head, else before its body ends, else at its end.
func Inject(page, tag []byte) []byte {
	lower := bytes.ToLower(page)
	if at := headEnd(lower); at >= 0 {
		return splice(page, at, tag)
	}
	if at := bytes.LastIndex(lower, []byte("</body")); at >= 0 {
		return splice(page, at, tag)
	}
	return append(append([]byte{}, page...), tag...)
}

// headEnd is where the opening <head> tag ends, or -1; a <header> is not a head.
func headEnd(lower []byte) int {
	from := 0
	for {
		at := bytes.Index(lower[from:], []byte("<head"))
		if at < 0 {
			return -1
		}
		at += from
		next := at + len("<head")
		if next < len(lower) && (lower[next] == '>' || lower[next] == ' ' || lower[next] == '\t' || lower[next] == '\n') {
			end := bytes.IndexByte(lower[next:], '>')
			if end < 0 {
				return -1
			}
			return next + end + 1
		}
		from = next
	}
}

func splice(page []byte, at int, tag []byte) []byte {
	out := make([]byte, 0, len(page)+len(tag))
	out = append(out, page[:at]...)
	out = append(out, tag...)
	return append(out, page[at:]...)
}
