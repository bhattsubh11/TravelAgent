import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { fakeDependencies, testWrapper, job, request } from '@/test/fixtures';
import { sampleRankings } from '@/infrastructure/services/sampleRankings';
import { RankingsPage } from './RankingsPage';
describe('rankings interactions', () => {
  it('shows ten mock results, exposes details, sorts, and recovers from an empty budget filter', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.getResearchStatus = async () => ({
      ...job,
      status: 'completed',
      request: { ...request, budgetInr: 10000 },
    });
    dependencies.travel.getRankedResults = async () => sampleRankings(request);
    const user = userEvent.setup();
    render(<RankingsPage />, { wrapper: testWrapper(dependencies) });
    await screen.findByText('10 of 10 escapes');
    expect(screen.getAllByRole('article')).toHaveLength(10);
    await user.click(within(screen.getAllByRole('article')[0]!).getByText('Why this escape?'));
    expect(screen.getAllByText('Source evidence · demo placeholders')[0]).toBeVisible();
    await user.selectOptions(screen.getByLabelText('Sort destinations'), 'cost-desc');
    expect(
      within(screen.getAllByRole('article')[0]!).getByRole('heading', { level: 2 }),
    ).toHaveTextContent('Sidemen');
    await user.click(screen.getByRole('checkbox'));
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Show all sample escapes' }));
    expect(screen.getAllByRole('article')).toHaveLength(10);
  });
});
