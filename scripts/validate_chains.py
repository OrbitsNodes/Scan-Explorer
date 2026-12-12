import json
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen


REQUIRED_FIELDS = {
    "id": str,
    "name": str,
    "chainId": str,
    "prefix": str,
    "denom": str,
    "display": str,
    "decimals": int,
    "lcd": str,
    "rpc": str,
}


def check_endpoint(url: str, timeout: int = 6) -> bool:
    try:
        req = Request(url, headers={"User-Agent": "LUXA-Explorer-Validator/1.0"})
        with urlopen(req, timeout=timeout) as resp:
            return 200 <= resp.status < 500
    except URLError:
        return False
    except Exception:
        return False


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    chain_files = (
        (root / "chains.json", "mainnet"),
        (root / "chains.testnet.json", "testnet"),
    )
    public_dir = root / "public"
    errors: list[str] = []
    seen_chain_ids: set[str] = set()
    chain_groups: list[tuple[Path, str, list]] = []

    for chains_path, expected_type in chain_files:
        if not chains_path.exists():
            errors.append(f"{chains_path.name} not found.")
            continue

        try:
            chains = json.loads(chains_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in {chains_path.name}: {exc}")
            continue

        if not isinstance(chains, list) or not chains:
            errors.append(f"{chains_path.name} must be a non-empty list.")
            continue

        chain_groups.append((chains_path, expected_type, chains))

    for chains_path, expected_type, chains in chain_groups:
        for idx, chain in enumerate(chains):
            if not isinstance(chain, dict):
                errors.append(f"{chains_path.name} item #{idx} is not an object.")
                continue

            chain_label = chain.get("id") or f"index {idx}"

            chain_id = chain.get("chainId")
            if isinstance(chain_id, str) and chain_id.strip():
                if chain_id in seen_chain_ids:
                    errors.append(f"[{chain_label}] Duplicate chainId '{chain_id}' is not allowed.")
                else:
                    seen_chain_ids.add(chain_id)

            for field, field_type in REQUIRED_FIELDS.items():
                val = chain.get(field)
                if field not in chain or not isinstance(val, field_type) or (
                    field_type is str and not val.strip()
                ):
                    errors.append(
                        f"[{chain_label}] Missing or invalid '{field}' (expected {field_type.__name__})."
                    )

            if expected_type == "testnet" and chain.get("type") != "testnet":
                errors.append(f"[{chain_label}] Chains in chains.testnet.json must have type 'testnet'.")
            if expected_type == "mainnet" and chain.get("type") == "testnet":
                errors.append(f"[{chain_label}] Testnets must be listed in chains.testnet.json.")

            if isinstance(chain.get("decimals"), int) and chain["decimals"] < 0:
                errors.append(f"[{chain_label}] 'decimals' cannot be negative.")

            logo = chain.get("logo")
            if isinstance(logo, str) and logo.startswith("/"):
                logo_file = public_dir / logo.lstrip("/")
                if not logo_file.exists():
                    errors.append(f"[{chain_label}] Logo file missing on disk: {logo}")

            for endpoint_key in ("rpc", "lcd"):
                url = chain.get(endpoint_key)
                if isinstance(url, str) and url.startswith("http"):
                    if not check_endpoint(url):
                        print(f"WARN [{chain_label}] {endpoint_key.upper()} unreachable right now: {url}")

    if errors:
        print("Validation failed:")
        for err in errors:
            print(f"  - {err}")
        return 1

    counts = {
        chain_type: sum(len(chains) for _, group_type, chains in chain_groups if group_type == chain_type)
        for chain_type in ("mainnet", "testnet")
    }
    print(
        "OK: Validated "
        f"{counts['mainnet']} mainnet and {counts['testnet']} testnet chains "
        "in chains.json and chains.testnet.json."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())