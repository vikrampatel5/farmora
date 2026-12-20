import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/utils';

describe('routing', () => {
  it('renders the home page with featured produce', async () => {
    renderApp('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /good food begins with good roots/i }),
    ).toBeInTheDocument();
    expect((await screen.findAllByRole('link', { name: 'Desi Tomatoes' })).length).toBeGreaterThan(0);
    await waitFor(() => expect(document.title).toBe('FARMORA — From Farms to Your Home'));
  });

  it('shows a category with only its products', async () => {
    renderApp('/shop/fruits');
    expect(await screen.findByRole('heading', { level: 1, name: 'Fruits' })).toBeInTheDocument();
    expect(await screen.findByText('4 products')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Desi Tomatoes' })).not.toBeInTheDocument();
  });

  it('shows a helpful 404 for unknown routes and products', async () => {
    renderApp('/no-such-page');
    expect(await screen.findByRole('heading', { name: /couldn't find that page/i })).toBeInTheDocument();
  });

  it('redirects protected pages to sign in', async () => {
    const { router } = renderApp('/account/orders');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toContain('next=%2Faccount%2Forders');
  });
});

describe('shopping', () => {
  it('searches the catalogue from the shop page', async () => {
    const { user } = renderApp('/shop');
    await screen.findByText('14 products');
    await user.type(screen.getByRole('searchbox', { name: /search produce/i }), 'spin');
    expect(await screen.findByText('1 product · “spin”')).toBeInTheDocument();
  });

  it('adds a product from its card and updates the basket count', async () => {
    const { user } = renderApp('/shop');
    await user.click(await screen.findByRole('button', { name: 'Add Desi Tomatoes, 500 g, to basket' }));
    expect(await screen.findByRole('button', { name: 'Basket, 1 item' })).toBeInTheDocument();
    expect(await screen.findByRole('group', { name: 'Desi Tomatoes 500 g' })).toBeInTheDocument();
  });

  it('lets shoppers pick a pack size on the product page', async () => {
    const { user } = renderApp('/product/desi-tomatoes');
    await user.click(await screen.findByRole('radio', { name: /1 kg/ }));
    await user.click(screen.getByRole('button', { name: /add to basket · ₹60/i }));
    await user.click(await screen.findByRole('button', { name: 'Basket, 1 item' }));
    const basket = await screen.findByRole('dialog', { name: 'Your basket' });
    expect(within(basket).getByText(/1 kg · ₹60 each/)).toBeInTheDocument();
    expect(within(basket).getAllByText('₹60').length).toBeGreaterThan(0);
  });

  it('disables adding a sold-out product', async () => {
    renderApp('/product/pomegranate');
    expect(await screen.findByRole('button', { name: /currently unavailable/i })).toBeDisabled();
  });

  it('applies a promo code in the basket and shows a clear error when not eligible', async () => {
    const { user } = renderApp('/product/red-apples');
    await user.click(await screen.findByRole('radio', { name: /1 kg/ }));
    await user.click(screen.getByRole('button', { name: /add to basket/i }));
    await user.click(await screen.findByRole('button', { name: 'Basket, 1 item' }));
    const basket = await screen.findByRole('dialog', { name: 'Your basket' });
    await user.type(within(basket).getByLabelText('Promo code'), 'FRESH50');
    await user.click(within(basket).getByRole('button', { name: 'Apply' }));
    expect(await within(basket).findByRole('alert')).toHaveTextContent(/Add ₹154 more to use FRESH50/);
    await user.click(within(basket).getByRole('button', { name: 'Increase Red Apples 1 kg' }));
    await within(basket).findByText(/2 items/);
    await user.clear(within(basket).getByLabelText('Promo code'));
    await user.type(within(basket).getByLabelText('Promo code'), 'fresh50');
    await user.click(within(basket).getByRole('button', { name: 'Apply' }));
    expect(await within(basket).findByText('FRESH50')).toBeInTheDocument();
    expect(within(basket).getByText('−₹50')).toBeInTheDocument();
    expect(within(basket).getByText('₹474')).toBeInTheDocument(); // 490 − 50 + 29 delivery + 5 handling
  });
});

describe('authentication', () => {
  it('validates the registration form before submitting', async () => {
    const { user } = renderApp('/register');
    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument();
  });

  it('registers and lands on the requested page', async () => {
    const { user, router } = renderApp('/login?next=/account/wallet');
    await user.click(await screen.findByRole('tab', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/your name/i), 'Asha Patil');
    await user.type(screen.getByLabelText(/^email\s*\*?$/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/create a password/i), 'freshveg123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/account/wallet'));
    expect(await screen.findByText('120')).toBeInTheDocument();
  });

  it('refuses off-site redirects after sign in', async () => {
    const { user, router } = renderApp('/register?next=//evil.example');
    await user.type(await screen.findByLabelText(/your name/i), 'Asha Patil');
    await user.type(screen.getByLabelText(/^email\s*\*?$/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/create a password/i), 'freshveg123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/account'));
  });
});

describe('local experience', () => {
  it('switches the interface and product names to Hindi', async () => {
    const { user } = renderApp('/shop');
    await screen.findByText('14 products');
    await user.click(screen.getAllByRole('button', { name: /हिंदी में देखें/ })[0]!);
    expect(await screen.findByRole('heading', { level: 1, name: 'ताज़ी सब्ज़ियाँ और फल।' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'टमाटर' })).toBeInTheDocument();
    expect(screen.getByText('14 चीज़ें')).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.lang).toBe('hi'));
    window.localStorage.clear();
  });

  it('finds produce by its Hindi or transliterated name', async () => {
    renderApp('/shop?q=tamatar');
    expect(await screen.findByText('1 product · “tamatar”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Desi Tomatoes' })).toBeInTheDocument();
  });

  it('adds a chosen pack size from quick view', async () => {
    const { user } = renderApp('/shop');
    await user.click(await screen.findByRole('button', { name: 'Quick view: Desi Tomatoes' }));
    const sheet = await screen.findByRole('dialog', { name: 'Desi Tomatoes' });
    await user.click(within(sheet).getByRole('radio', { name: /1 kg/ }));
    await user.click(within(sheet).getByRole('button', { name: /add to basket · ₹60/i }));
    expect(await screen.findByRole('button', { name: 'Basket, 1 item' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Desi Tomatoes' })).not.toBeInTheDocument(),
    );
  });

  it('shows the seasonal calendar with produce we sell linked to the shop', async () => {
    const { user } = renderApp('/seasons');
    expect(await screen.findByRole('heading', { level: 1, name: 'What grows when.' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Jan/ }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByRole('link', { name: /Cauliflower/ })).toHaveAttribute(
      'href',
      '/product/cauliflower',
    );
    expect(within(panel).getByText('Peas')).toBeInTheDocument();
  });
});
