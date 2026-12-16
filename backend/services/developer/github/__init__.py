"""All GitHub: the repository on disk, and the API above it.

  manager.py       GithubManager — the one entry point
  repository.py    clone / pull, with the hardened git invocation
  worktree.py      a project's throwaway trees, and where they live
  pull_requests.py PR reads, and posting a review
  file_change.py   one file's change, read off disk before GitHub has it

Credentials are resolved here and nowhere else. `clients/github/` stays
the raw HTTP client underneath; this is the project-aware layer.
"""
