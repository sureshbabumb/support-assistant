"""Knowledge base: load policy docs, split, index, and expose a retriever.

BM25 keeps the demo dependency-free (no embedding model or extra API key). To use
a vector store instead, replace `get_retriever()` with e.g. Chroma/FAISS plus an
embeddings model; the rest of the app only depends on the retriever interface.
"""
import re
from functools import lru_cache

from langchain_community.retrievers import BM25Retriever
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from .config import POLICY_DIR


_STOPWORDS = frozenset(
    "a an and are as at be by can do does for from have how i if in is it me my of on or so "
    "that the their there this to was we what when where which who will with you your long much "
    "many get need want please tell about".split()
)


def _stem(tok: str) -> str:
    """Crude plural/-ing stemming so 'returns'/'returned'/'returning' match 'return'."""
    for suffix in ("ing", "ed", "es", "s"):
        if len(tok) > len(suffix) + 3 and tok.endswith(suffix):
            return tok[: -len(suffix)]
    return tok


def _tokenize(text: str) -> list[str]:
    return [_stem(t) for t in re.findall(r"[a-z0-9$]+", text.lower()) if t not in _STOPWORDS]


def load_documents() -> list[Document]:
    docs = []
    for path in sorted(POLICY_DIR.glob("*.md")):
        docs.append(Document(page_content=path.read_text(encoding="utf-8"),
                             metadata={"source": path.stem}))
    return docs


@lru_cache(maxsize=1)
def get_retriever(k: int = 4) -> BM25Retriever:
    splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=60)
    chunks = splitter.split_documents(load_documents())
    return BM25Retriever.from_documents(chunks, preprocess_func=_tokenize, k=k)


def format_context(docs: list[Document]) -> str:
    return "\n\n".join(f"[{d.metadata.get('source', 'kb')}]\n{d.page_content}" for d in docs)
