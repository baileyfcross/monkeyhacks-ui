const SKINPORT_URL = 'https://api.skinport.com/v1/items?app_id=730&currency=USD';
const CACHE_TTL_MS = 5 * 60 * 1000;

const WEAR_PATTERN = / \((Factory New|Minimal Wear|Field-Tested|Well-Worn|Battle-Scarred)\)$/;
const NAME_PREFIX_PATTERN = /^(★ )?(StatTrak™ |Souvenir )?/;

let cache = null;

function parseName(marketHashName) {
  const wear = marketHashName.match(WEAR_PATTERN)?.[1];
  const [base] = marketHashName.split(' | ');

  return {
    displayName: marketHashName.replace(WEAR_PATTERN, ''),
    wear,
    // Only weapon skins have a wear, so stickers, cases and agents get no weapon.
    weapon: wear ? base.replace(NAME_PREFIX_PATTERN, '') : undefined,
  };
}

function normalizeItem(item) {
  const marketHashName = item.market_hash_name?.trim();

  if (!marketHashName) {
    return null;
  }

  return {
    marketHashName,
    ...parseName(marketHashName),
    lowestPrice: item.min_price ?? null,
    quantity: item.quantity,
    marketUrl: item.market_page ?? item.item_page,
    lastUpdated: (item.updated_at ? new Date(item.updated_at * 1000) : new Date()).toISOString(),
  };
}

async function fetchPrices() {
  const response = await fetch(SKINPORT_URL, {
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'br',
      'User-Agent': 'MonkeyHacks-Price-Watch/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Skinport returned status ${response.status}`);
  }

  const items = await response.json();

  return {
    items: items.map(normalizeItem).filter(Boolean),
    lastUpdated: new Date().toISOString(),
  };
}

module.exports = async function (context) {
  const respond = (status, body, cacheControl = 'no-store') => {
    context.res = {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': cacheControl,
      },
      body,
    };
  };

  try {
    if (!cache || Date.now() - cache.fetchedAt >= CACHE_TTL_MS) {
      cache = { fetchedAt: Date.now(), data: await fetchPrices() };
    }

    respond(200, { ...cache.data, stale: false }, 'public, max-age=300');
  } catch (error) {
    context.log.error('Failed to fetch skin prices:', error);

    if (cache) {
      respond(200, {
        ...cache.data,
        stale: true,
        error: 'Skinport is temporarily unavailable. Showing cached prices.',
      });
      return;
    }

    respond(502, {
      items: [],
      lastUpdated: new Date().toISOString(),
      stale: false,
      error: 'Unable to load price data right now. Please try again shortly.',
    });
  }
};
