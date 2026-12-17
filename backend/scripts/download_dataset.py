"""Download the official UCI Online Shoppers Purchasing Intention dataset.

Usage (from the backend folder):   python scripts/download_dataset.py

Source : https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset
License: CC BY 4.0 - Sakar, C. & Kastro, Y. (2018). DOI: 10.24432/C5F88Q
"""
import io
import sys
import zipfile
from pathlib import Path

import requests

BACKEND = Path(__file__).resolve().parent.parent
TARGET_FILE = BACKEND / "data" / "raw" / "online_shoppers_intention.csv"
ZIP_URL = "https://archive.ics.uci.edu/static/public/468/online+shoppers+purchasing+intention+dataset.zip"


def from_zip() -> bool:
    print(f"Trying direct download: {ZIP_URL}")
    r = requests.get(ZIP_URL, timeout=60)
    r.raise_for_status()
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        csvs = [n for n in z.namelist() if n.lower().endswith(".csv")]
        if not csvs:
            return False
        TARGET_FILE.write_bytes(z.read(csvs[0]))
    return True


def from_ucimlrepo() -> bool:
    print("Trying the 'ucimlrepo' package (pip install ucimlrepo)...")
    from ucimlrepo import fetch_ucirepo  # imported late: optional dependency

    ds = fetch_ucirepo(id=468)
    df = ds.data.features.copy()
    df["Revenue"] = ds.data.targets["Revenue"]
    df.to_csv(TARGET_FILE, index=False)
    return True


def main() -> None:
    TARGET_FILE.parent.mkdir(parents=True, exist_ok=True)
    ok = False
    try:
        ok = from_zip()
    except Exception as e:  # noqa: BLE001
        print(f"  direct download failed: {e}")
    if not ok:
        try:
            ok = from_ucimlrepo()
        except Exception as e:  # noqa: BLE001
            print(f"  ucimlrepo failed: {e}")
    if not ok:
        print("\nCould not download automatically. Download manually from:\n"
              "  https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset\n"
              f"and save the CSV as:\n  {TARGET_FILE}")
        sys.exit(1)
    print(f"Dataset saved to {TARGET_FILE}")


if __name__ == "__main__":
    main()
