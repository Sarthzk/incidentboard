import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatusControl from '../src/components/StatusControl.jsx';

describe('StatusControl', () => {
  it('shows only the statuses the server allows', () => {
    render(<StatusControl allowedNextStatuses={['closed', 'investigating']} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Move to closed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move to investigating' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move to open' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('reports the chosen status', async () => {
    const onChange = vi.fn();
    render(<StatusControl allowedNextStatuses={['resolved']} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Move to resolved' }));
    expect(onChange).toHaveBeenCalledWith('resolved');
  });

  it('shows a message and no buttons for a closed incident', () => {
    render(<StatusControl allowedNextStatuses={[]} onChange={() => {}} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText(/No further changes/)).toBeInTheDocument();
  });
});
