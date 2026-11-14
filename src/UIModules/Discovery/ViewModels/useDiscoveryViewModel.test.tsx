import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { fakeDependencies, testWrapper, request } from '@/test/fixtures';
import { useDiscoveryViewModel } from './useDiscoveryViewModel';
import { SearchForm } from '../Components/SearchForm';
function FormHarness() {
  const vm = useDiscoveryViewModel();
  return <SearchForm vm={vm} />;
}
function Location() {
  return <div>{useLocation().pathname}</div>;
}
describe('Discovery ViewModel and form', () => {
  it('resets dependent destination when the country changes', () => {
    const { result } = renderHook(() => useDiscoveryViewModel(), {
      wrapper: testWrapper(fakeDependencies()),
    });
    act(() => result.current.form.setValue('destinationId', 'id-2'));
    act(() => result.current.selectCountry('TH'));
    expect(result.current.form.getValues('destinationId')).toBe('all');
    expect(result.current.destinations.every((d) => d.country === 'TH')).toBe(true);
  });
  it('searches countries with the accessible combobox and resets destination', async () => {
    const user = userEvent.setup();
    render(<FormHarness />, { wrapper: testWrapper(fakeDependencies()) });
    await user.selectOptions(screen.getByLabelText('Destination'), 'id-2');
    await user.click(screen.getByRole('combobox', { name: /Country/ }));
    await user.type(await screen.findByRole('combobox', { name: 'Search countries' }), 'Thai');
    await user.click(screen.getByRole('option', { name: 'Thailand' }));
    expect(screen.getByLabelText('Destination')).toHaveValue('all');
    expect(screen.getByRole('option', { name: 'Krabi' })).toBeInTheDocument();
  });
  it('submits the validated request and navigates to the returned job', async () => {
    const dependencies = fakeDependencies();
    const user = userEvent.setup();
    render(
      <Routes>
        <Route path="/" element={<FormHarness />} />
        <Route path="/research/:jobId" element={<Location />} />
      </Routes>,
      { wrapper: testWrapper(dependencies) },
    );
    await user.click(screen.getByRole('button', { name: 'Find our escape' }));
    await waitFor(() => expect(screen.getByText('/research/test-job')).toBeInTheDocument());
    expect(dependencies.travel.startResearch).toHaveBeenCalledWith(request);
  });
  it('shows accessible validation and does not call the service for invalid input', async () => {
    const dependencies = fakeDependencies();
    const user = userEvent.setup();
    render(<FormHarness />, { wrapper: testWrapper(dependencies) });
    await user.clear(screen.getByLabelText(/Budget for two/));
    await user.type(screen.getByLabelText(/Budget for two/), '100');
    await user.click(screen.getByRole('button', { name: 'Find our escape' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter at least ₹10,000');
    expect(screen.getByLabelText(/Budget for two/)).toHaveAttribute('aria-invalid', 'true');
    expect(dependencies.travel.startResearch).not.toHaveBeenCalled();
  });
  it('presents a service failure and permits another submission', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.startResearch = async () => {
      throw new Error('Storage is unavailable.');
    };
    const user = userEvent.setup();
    render(<FormHarness />, { wrapper: testWrapper(dependencies) });
    await user.click(screen.getByRole('button', { name: 'Find our escape' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage is unavailable.');
    expect(screen.getByRole('button', { name: 'Find our escape' })).toBeEnabled();
  });
});
