"""How a setting is read from the environment. Lives in `utils.env` so
services that run without Django read it the same way."""

from utils.env import csv, flag, fraction, number, running_tests, text

__all__ = ['csv', 'flag', 'fraction', 'number', 'running_tests', 'text']
