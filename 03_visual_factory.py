"""Thin compatibility wrapper delegating visual resolution to 03_media_resolver.py."""

from importlib import import_module


def main() -> None:
    resolver = import_module("03_media_resolver")
    resolver.run_media_resolver()


if __name__ == "__main__":
    main()
