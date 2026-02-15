import os
from setuptools import setup, find_packages

setup(
    name="second-brain-indexer",
    version="0.1.0",
    packages=find_packages(),
    install_requires=[
        "chromadb>=0.4.0",
        "ollama>=0.1.0",
        "python-frontmatter>=1.0.0",
        "markdown>=3.5.0",
        "watchdog>=3.0.0",
        "numpy>=1.24.0",
        "tiktoken>=0.5.0",
    ],
    python_requires=">=3.9",
)
