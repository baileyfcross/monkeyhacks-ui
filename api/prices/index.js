const SKINPORT_API = 'https://api.skinport.com/v1';
const ITEM_PAGE = 'https://skinport.com/item/';
const CACHE_TTL_MS = 5 * 60 * 1000;
const RETRY_DELAY_MS = 60 * 1000;
const MAX_TOP_DEALS = 20;
const MIN_TOP_DEAL_PRICE = 1; // Keeps items worth a few cents off the home page.

// A deal needs enough recent sales to trust the usual price, and a saving worth having.
const MIN_MONTHLY_SALES = 5;
const MIN_DISCOUNT = 0.1;
const MIN_SAVING = 0.5;

let cache = null;
let pending = null;
let retryAt = 0;

const itemKey = (item) => `${item.market_hash_name}|${item.version ?? ''}`;

/** The lower of the weekly and monthly median sale prices, so one busy week can't fake a deal. */
function usualPrice(sales) {
  const month = sales?.last_30_days;
  const week = sales?.last_7_days;

  if (!month?.median || month.volume < MIN_MONTHLY_SALES) return undefined;
  if (!week?.median || week.volume < MIN_MONTHLY_SALES) return month.median;
  return Math.min(week.median, month.median);
}

function toSkinPrice(item, sales) {
  const price = item.min_price;
  const usual = usualPrice(sales);
  const saving = usual ? usual - price : 0;

  return {
    name: item.market_hash_name,
    version: item.version ?? undefined,
    price,
    usual,
    sold: sales?.last_30_days?.volume || undefined,
    quantity: item.quantity,
    page: item.item_page?.startsWith(ITEM_PAGE) ? item.item_page.slice(ITEM_PAGE.length) : undefined,
    deal: (saving >= MIN_SAVING && saving / usual >= MIN_DISCOUNT) || undefined,
  };
}

async function fetchSkinport(path) {
  const response = await fetch(`${SKINPORT_API}/${path}?app_id=730&currency=USD`, {
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'br',
      'User-Agent': 'MonkeyHacks-Price-Watch/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Skinport ${path} returned status ${response.status}`);
  }

  return response.json();
}

async function fetchPrices(log) {
  const [listings, history] = await Promise.all([
    fetchSkinport('items'),
    // Prices are still useful without the sales history, so carry on if only that fails.
    fetchSkinport('sales/history').catch((error) => {
      log.error('Failed to fetch sales history:', error);
      return [];
    }),
  ]);
  const salesByItem = new Map(history.map((sales) => [itemKey(sales), sales]));

  return {
    items: listings
      .filter((item) => item.market_hash_name && item.quantity > 0 && item.min_price > 0)
      .map((item) => toSkinPrice(item, salesByItem.get(itemKey(item)))),
    updatedAt: new Date().toISOString(),
  };
}

/** Refreshes the cache at most once at a time, and waits before retrying after a failure. */
async function getPrices(log) {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) return cache.data;
  if (now < retryAt) throw new Error('Waiting before contacting Skinport again');

  pending ??= fetchPrices(log)
    .then((data) => {
      cache = { fetchedAt: Date.now(), data };
      return data;
    })
    .catch((error) => {
      retryAt = Date.now() + RETRY_DELAY_MS;
      throw error;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
}

function topDeals(items, count) {
  return items
    .filter((item) => item.deal && item.price >= MIN_TOP_DEAL_PRICE)
    .sort((a, b) => a.price / a.usual - b.price / b.usual)
    .slice(0, count);
}

/** GET /api/prices returns every listed item. GET /api/prices?top=4 returns only the best deals. */
module.exports = async function (context, req) {
  const top = Math.min(Number.parseInt(req.query.top, 10) || 0, MAX_TOP_DEALS);

  const respond = (status, data, cacheControl = 'no-store') => {
    context.res = {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': cacheControl,
      },
      body: { ...data, items: top > 0 ? topDeals(data.items, top) : data.items },
    };
  };

  try {
    respond(200, await getPrices(context.log), 'public, max-age=300');
  } catch (error) {
    context.log.error('Failed to fetch skin prices:', error);

    if (cache) {
      respond(200, {
        ...cache.data,
        error: 'Skinport is temporarily unavailable. Showing earlier prices.',
      });
      return;
    }

    respond(502, {
      items: [],
      updatedAt: new Date().toISOString(),
      error: 'Unable to load price data right now. Please try again shortly.',
    });
  }
};
