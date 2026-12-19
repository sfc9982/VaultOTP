import { useState } from 'react';
import type { VaultTotpItem } from '../utils/bitwardenParser';

const serviceDomains = new Map([
  ['github', 'github.com'], ['google', 'google.com'], ['microsoft', 'microsoft.com'],
  ['bitwarden', 'bitwarden.com'], ['gitlab', 'gitlab.com'], ['discord', 'discord.com'],
  ['steam', 'steampowered.com'], ['aws', 'aws.amazon.com'], ['apple', 'apple.com'],
  ['cloudflare', 'cloudflare.com'], ['openai', 'openai.com'], ['dropbox', 'dropbox.com'],
]);

function iconDomain(item: VaultTotpItem) {
  const service = item.name.trim().toLowerCase();
  const domain = item.domain?.toLowerCase() || serviceDomains.get(service)
    || serviceDomains.get(item.totp.issuer.toLowerCase());
  if (!domain) return null;
  // Only send hostnames, excluding IP addresses, local names and non-web URIs.
  if (item.uri?.includes('://') && !/^https?:\/\//i.test(item.uri)) return null;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return null;
  if (/\.(local|internal|lan|home|localhost|test|invalid|example|arpa|corp|intra)$/.test(domain)) return null;
  return domain;
}

interface SiteIconProps {
  item: VaultTotpItem;
  enabled: boolean;
}

export function SiteIcon({ item, enabled }: SiteIconProps) {
  const [failedDomain, setFailedDomain] = useState<string | null>(null);
  const domain = enabled && iconDomain(item);
  return (
    <span className="site-icon" aria-hidden="true">
      {domain && domain !== failedDomain ? (
        <img
          key={domain}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          src={`https://icons.bitwarden.net/${domain}/icon.png`}
          onError={() => setFailedDomain(domain)}
        />
      ) : item.name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
}
