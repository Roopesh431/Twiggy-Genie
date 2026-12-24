export type AddressLabel = "Home" | "Office" | "Others";

export type SavedAddressMap = Partial<Record<AddressLabel, string>>;

const LABELS: AddressLabel[] = ["Home", "Office", "Others"];

/**
 * Parse markdown-formatted saved addresses from profile.address, e.g.:
 * **Home**: Flat 402, Indiranagar
 * **Office**: WeWork Galaxy, MG Road
 */
export function parseSavedAddresses(raw: string | null | undefined): SavedAddressMap {
  if (!raw || !raw.trim()) return {};
  const result: SavedAddressMap = {};
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);

  let matchedAny = false;
  for (const line of lines) {
    const match = line.match(/^\*\*(Home|Office|Others)\*\*:\s*(.+)$/i);
    if (match) {
      matchedAny = true;
      const key = (match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase()) as AddressLabel;
      result[key] = match[2].trim();
    }
  }

  if (!matchedAny && raw.trim()) {
    result.Home = raw.trim();
  }
  return result;
}

/**
 * Serialize labeled addresses into compact markdown for storage in profile.address.
 */
export function formatSavedAddresses(map: SavedAddressMap): string | null {
  const lines: string[] = [];
  for (const label of LABELS) {
    const val = (map[label] || "").trim();
    if (val) {
      lines.push(`**${label}**: ${val}`);
    }
  }
  return lines.length > 0 ? lines.join("\n") : null;
}

export function upsertSavedAddress(
  raw: string | null | undefined,
  label: AddressLabel,
  value: string
): string | null {
  const map = parseSavedAddresses(raw);
  if (value.trim()) {
    map[label] = value.trim();
  } else {
    delete map[label];
  }
  return formatSavedAddresses(map);
}
