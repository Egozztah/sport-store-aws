import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('GymTitan storefront end-to-end flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('filters catalog, selects variants, adds to cart, creates order, tracks and advances status', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Renders all 12 products initially
    expect(screen.getByText('12 productos encontrados')).toBeInTheDocument();

    // 2. Filter by Gym category
    await user.click(screen.getByRole('button', { name: 'Gym' }));
    expect(screen.getByText('3 productos encontrados')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Camiseta Compresión Titan Core' }),
    ).toBeInTheDocument();

    // 3. Search within category
    const searchInput = screen.getByLabelText('Buscar prenda o referencia');
    await user.type(searchInput, 'Titan');
    expect(screen.getByText('1 producto encontrado')).toBeInTheDocument();

    // 4. Sort and select color & size on Titan Core
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'price-asc');
    await user.click(
      screen.getByRole('radio', {
        name: 'Azul acero para Camiseta Compresión Titan Core',
      }),
    );
    await user.click(
      screen.getByRole('radio', {
        name: 'Talla L para Camiseta Compresión Titan Core',
      }),
    );

    // 5. Add to cart & verify badge count
    await user.click(screen.getByRole('button', { name: 'Añadir al carrito' }));
    expect(
      screen.getByRole('button', { name: 'Abrir carrito (1 artículo)' }),
    ).toBeInTheDocument();

    // 6. Open cart dialog, increment qty to reach free shipping (>= 70 €)
    await user.click(
      screen.getByRole('button', { name: 'Abrir carrito (1 artículo)' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Tu carrito' });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/Te faltan/i)).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Añadir una unidad de Camiseta Compresión Titan Core talla L',
      }),
    );
    expect(
      within(dialog).getByText('Tienes envío estándar gratuito.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Gratis')).toBeInTheDocument();

    // 7. Proceed to checkout
    await user.click(within(dialog).getByRole('button', { name: 'Tramitar pedido' }));
    expect(
      screen.getByRole('heading', { name: 'Tramitar pedido' }),
    ).toBeInTheDocument();

    // 8. Submit invalid form first to verify accessible ARIA invalid sync
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    const nameInput = screen.getByLabelText('Nombre completo');
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');

    // 9. Fill valid shipping details and submit order
    await user.type(nameInput, 'Diego Sola');
    await user.type(screen.getByLabelText('Correo electrónico'), 'diego@ejemplo.es');
    await user.type(
      screen.getByLabelText('Dirección de entrega'),
      'Calle Mayor 12, 2º A',
    );
    await user.type(screen.getByLabelText('Ciudad'), 'Madrid');
    await user.type(screen.getByLabelText('Código postal'), '28013');

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    // 10. Verify confirmation screen and extract generated ORD-2026-XXXX code
    expect(
      await screen.findByRole('heading', { name: 'Pedido creado correctamente' }),
    ).toBeInTheDocument();
    const codeElement = screen.getByText(/^ORD-2026-\d{4}$/);
    const createdCode = codeElement.textContent?.trim() ?? '';
    expect(createdCode).toMatch(/^ORD-2026-\d{4}$/);

    // 11. Navigate to tracking and search the created order code
    await user.click(screen.getByRole('button', { name: 'Seguir mi pedido' }));
    expect(
      await screen.findByRole('heading', { name: 'Seguimiento de pedidos' }),
    ).toBeInTheDocument();

    const trackerInput = screen.getByLabelText('Código de pedido');
    await user.clear(trackerInput);
    await user.type(trackerInput, createdCode);
    await user.click(screen.getByRole('button', { name: 'Buscar pedido' }));

    expect(
      await screen.findByRole('heading', { name: createdCode }),
    ).toBeInTheDocument();

    // 12. Advance status through the full timeline via Demo Admin Panel
    const adminPanel = screen.getByRole('complementary', {
      name: 'Panel demo de administración',
    });

    await user.click(
      within(adminPanel).getByRole('button', { name: 'Avanzar a Preparando' }),
    );
    expect(
      await within(adminPanel).findByRole('button', { name: 'Avanzar a Enviado' }),
    ).toBeInTheDocument();

    await user.click(
      within(adminPanel).getByRole('button', { name: 'Avanzar a Enviado' }),
    );
    expect(
      await within(adminPanel).findByRole('button', { name: 'Avanzar a Entregado' }),
    ).toBeInTheDocument();

    await user.click(
      within(adminPanel).getByRole('button', { name: 'Avanzar a Entregado' }),
    );
    expect(
      await within(adminPanel).findByText('Este pedido ha alcanzado su estado final.'),
    ).toBeInTheDocument();

    // 13. Select seeded order ORD-2026-1088 and cancel it
    await user.click(screen.getByRole('button', { name: /ORD-2026-1088/i }));
    expect(
      await screen.findByRole('heading', { name: 'ORD-2026-1088' }),
    ).toBeInTheDocument();
    await user.click(
      within(
        screen.getByRole('complementary', { name: 'Panel demo de administración' }),
      ).getByRole('button', { name: 'Cancelar pedido' }),
    );
    expect(
      await screen.findByText(/Este pedido está cancelado/i),
    ).toBeInTheDocument();
  });
});
