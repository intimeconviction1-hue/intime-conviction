import re

def verify_sha(remote, checkout, expected=None):
    if not all(re.fullmatch(r'[0-9a-f]{40}', s or '') for s in (remote, checkout)):
        raise ValueError('Invalid SHA')
    if remote != checkout or (expected is not None and remote != expected):
        raise ValueError('Editorial SHA mismatch')
    return remote

def cache_allowed(remote, checkout, marker, expected_paths, rss_paths, public_paths):
    verify_sha(remote, checkout)
    paths = set(expected_paths)
    return bool(paths and marker == remote and paths <= set(rss_paths) and paths <= set(public_paths))
