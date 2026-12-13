import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { ServiceError } from '@/core/application/errors';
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
const submit = () => screen.getByRole('button', { name: 'Find our escape' });
function renderForm(dependencies = fakeDependencies()) {
  render(<FormHarness />, { wrapper: testWrapper(dependencies) });
  return { dependencies, user: userEvent.setup() };
}
describe('Discovery ViewModel and form', () => {
  it('clears the destination when the country changes', () => {
    const { result } = renderHook(() => useDiscoveryViewModel(), {
      wrapper: testWrapper(fakeDependencies()),
    });
    act(() => result.current.form.setValue('destination', 'Bali'));
    act(() => result.current.selectCountry('TH'));
    expect(result.current.form.getValues('destination')).toBe('');
  });
  it('lists the countries from the service in the combobox', async () => {
    const { user, dependencies } = renderForm();
    await user.click(await screen.findByRole('combobox', { name: /Country/ }));
    await user.type(await screen.findByRole('combobox', { name: 'Search countries' }), 'Thai');
    await user.click(await screen.findByRole('option', { name: 'Thailand' }));
    expect(screen.getByRole('combobox', { name: /Country/ })).toHaveTextContent('Thailand');
    expect(dependencies.travel.listCountries).toHaveBeenCalled();
  });
  it('offers a retry when countries cannot be loaded', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.listCountries = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue([{ code: 'ID', name: 'Indonesia' }]);
    const { user } = renderForm(dependencies);
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /Country/ })).toHaveTextContent('Indonesia'),
    );
  });
  it('offers the fixed preference list only', async () => {
    const { user } = renderForm();
    expect(screen.queryByRole('textbox', { name: /preference/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quiet' }));
    expect(screen.getByRole('button', { name: 'Quiet' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('starts with one traveller and counts up and down', async () => {
    const { user, dependencies } = renderForm();
    const remove = screen.getByRole('button', { name: 'Remove a traveller' });
    expect(remove).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Add a traveller' }));
    await user.click(screen.getByRole('button', { name: 'Add a traveller' }));
    await user.click(remove);
    expect(screen.getByLabelText(/Budget for 2 people/)).toBeInTheDocument();
    await user.click(submit());
    await waitFor(() =>
      expect(dependencies.travel.startResearch).toHaveBeenCalledWith({ ...request, travellers: 2 }),
    );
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
    await user.click(submit());
    await waitFor(() => expect(screen.getByText('/research/test-job')).toBeInTheDocument());
    expect(dependencies.travel.startResearch).toHaveBeenCalledWith(request);
  });
  it('shows accessible validation and does not call the service for invalid input', async () => {
    const { user, dependencies } = renderForm();
    await user.clear(screen.getByLabelText(/Budget for 1 person/));
    await user.type(screen.getByLabelText(/Budget for 1 person/), '0');
    await user.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a budget of at least 1.');
    expect(screen.getByLabelText(/Budget for 1 person/)).toHaveAttribute('aria-invalid', 'true');
    expect(dependencies.travel.startResearch).not.toHaveBeenCalled();
  });
  it('shows server field errors on the matching field', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.startResearch = async () => {
      throw new ServiceError('Invalid', 400, 'validation_failed', {
        country: ['Country not supported'],
      });
    };
    const { user } = renderForm(dependencies);
    await user.click(submit());
    expect(await screen.findByText('Country not supported')).toBeInTheDocument();
    expect(screen.getByText('Check the highlighted fields.')).toBeInTheDocument();
  });
  it('presents a service failure and permits another submission', async () => {
    const dependencies = fakeDependencies();
    dependencies.travel.startResearch = async () => {
      throw new Error('Storage is unavailable.');
    };
    const { user } = renderForm(dependencies);
    await user.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage is unavailable.');
    expect(submit()).toBeEnabled();
  });
});
