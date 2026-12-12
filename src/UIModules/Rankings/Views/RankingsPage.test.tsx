import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import type { ResearchResults } from '@/core/model/travel';
import { fakeDependencies, testWrapper, job, request, results } from '@/test/fixtures';
import { RankingsPage } from './RankingsPage';
function setup(data: ResearchResults | null = results, budget = 2500) {
  const dependencies = fakeDependencies();
  dependencies.travel.getResearchStatus = async () => ({
    ...job,
    status: 'Completed',
    request: { ...request, budget, currency: 'USD' },
  });
  dependencies.travel.getRankedResults = async () => data;
  render(<RankingsPage />, { wrapper: testWrapper(dependencies) });
  return userEvent.setup();
}
const articles = () => screen.getAllByRole('article');
describe('rankings page with a real payload', () => {
  it('shows cost in the job currency, six score parts, warnings, and the mock notice', async () => {
    setup();
    await screen.findByText('4 of 4 escapes');
    const first = within(articles()[0]!);
    expect(first.getByRole('heading', { level: 2 })).toHaveTextContent('Ubud');
    expect(first.getByText(/1,625/)).toBeInTheDocument();
    for (const label of [
      'Budget fit',
      'Romance',
      'Preferences',
      'Season',
      'Convenience',
      'Confidence',
    ])
      expect(first.getByRole('meter', { name: label })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Warnings' })).toHaveTextContent('MOCK DATA');
    expect(
      screen.getByRole('complementary', { name: 'Simulated data notice' }),
    ).toBeInTheDocument();
  });
  it('shows details and recovers from an empty budget filter', async () => {
    const user = setup(results, 1);
    await screen.findByText('4 of 4 escapes');
    await user.click(within(articles()[0]!).getByText('Why this escape?'));
    expect(within(articles()[0]!).getByText('Source evidence')).toBeVisible();
    expect(within(articles()[0]!).getAllByText('Mock source.')[0]).toBeVisible();
    await user.click(screen.getByRole('checkbox'));
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Show all escapes' }));
    expect(articles()).toHaveLength(4);
  });
  it('handles a missing cost and hides the mock notice for real data', async () => {
    setup({
      ...results,
      isMock: false,
      warnings: [],
      destinations: [
        { ...results.destinations[0]!, estimatedCost: null, isMock: false, evidence: [] },
      ],
    });
    expect(await screen.findByText('Cost not available')).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
  it('treats results that are not ready as still unfolding', async () => {
    setup(null);
    expect(await screen.findByText('Your research is still unfolding.')).toBeInTheDocument();
  });
});
