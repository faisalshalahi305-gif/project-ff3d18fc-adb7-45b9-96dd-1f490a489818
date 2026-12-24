import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BookPage } from '@/components/training/BookPage';
import { QuestionReview } from '@/components/training/shared';
import type { Question } from '@/lib/model';

vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/training.functions', () => ({
  getDashboard: vi.fn(),
  getFavorites: vi.fn(async () => []),
  toggleFavorite: vi.fn(),
}));

const question: Question = {
  id: '8e1f10fd-df3a-4db0-a0f4-9419db561d01',
  ruleId: '9e8c90f0-b0aa-4a1a-bdb8-65a281f49201',
  ruleNumber: 1,
  ruleTitle: 'جمع عددين لهما الإشارة نفسها',
  text: 'أوجد قيمة (-3) + (-4).',
  options: ['-7', '7', '-1', '1'],
  correct: 0,
  solution: 'نجمع القيمتين ونضع الإشارة السالبة.',
  original: 'أوجد قيمة -3 - 4.',
  sourceMethod: 'نجمع 3 + 4 = 7، ثم نضع الإشارة السالبة.',
  page: 5,
  expression: '(-3)+(-4)',
  answer: 0,
};

function withQueryClient(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('original book page with question solutions', () => {
  it('uses lazy loading, shows rule numbers, zooms and keeps the original error message', () => {
    const { container } = render(<BookPage page={5} ruleNumbers={[1, 3]} />);
    const image = screen.getByRole('img', { name: /صفحة ٥ الأصلية/ });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(screen.getByRole('heading', { name: 'كتاب التأسيس · صفحة ٥' })).toBeVisible();
    expect(screen.getByText('لقواعد المنصة: ١، ٣')).toBeVisible();

    const zoom = screen.getByRole('button', { name: 'تكبير الصفحة' });
    fireEvent.click(zoom);
    expect(screen.getByRole('button', { name: 'تصغير الصفحة' })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.book-page-image')).toHaveClass('expanded');

    fireEvent.error(image);
    expect(screen.getByRole('alert')).toHaveTextContent('تعذر عرض صفحة الكتاب الأصلية. أعد تحميل الصفحة للمحاولة مجدداً.');
  });

  it('renders the rule page under every solution even when the rule repeats', () => {
    const second = { ...question, id: '209c4f87-2b0d-47a8-8f4f-573d5817a002' };
    const { container } = render(withQueryClient(<><QuestionReview question={question} showBookPage /><QuestionReview question={second} showBookPage /></>));
    const cards = container.querySelectorAll('.review-card');
    expect(cards).toHaveLength(2);
    for (const card of cards) {
      fireEvent.click(within(card as HTMLElement).getByText('عرض طريقة الحل والمثال الموثق'));
      expect(within(card as HTMLElement).getByRole('heading', { name: 'كتاب التأسيس · صفحة ٥' })).toBeVisible();
      expect(within(card as HTMLElement).getByRole('img', { name: /صفحة ٥ الأصلية/ })).toHaveAttribute('loading', 'lazy');
    }
  });
});
