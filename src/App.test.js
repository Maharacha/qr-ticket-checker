import { act, fireEvent, render, screen } from '@testing-library/react';
import { Html5Qrcode } from 'html5-qrcode';
import App from './App';

jest.mock('html5-qrcode');

test('loads both bundled scan sounds when the scanner starts', () => {
  Html5Qrcode.mockImplementation(() => ({
    start: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn().mockResolvedValue(undefined),
  }));
  const createAudio = jest.spyOn(window, 'Audio').mockImplementation(() => ({}));

  try {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /start scanner/i }));

    expect(createAudio).toHaveBeenCalledWith(`${process.env.PUBLIC_URL}/sounds/success.wav`);
    expect(createAudio).toHaveBeenCalledWith(`${process.env.PUBLIC_URL}/sounds/error.wav`);
  } finally {
    createAudio.mockRestore();
  }
});

describe('returning to the camera after a scan', () => {
  let start;
  let onScan;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    start = jest.fn(async (_camera, _config, onSuccess) => {
      onScan = onSuccess;
    });
    Html5Qrcode.mockImplementation(() => ({
      start,
      stop: jest.fn().mockResolvedValue(undefined),
    }));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    localStorage.clear();
  });

  async function advanceTime(ms) {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  }

  function startScanning() {
    fireEvent.click(screen.getByRole('button', { name: 'Start Scanner' }));
  }

  test.each(['ticket123', 'ticket789'])('returns to the camera five seconds after scanning %s', async (ticket) => {
    const { container } = render(<App />);
    startScanning();
    await act(async () => onScan(ticket));

    await advanceTime(4999);
    expect(container.querySelector('#qr-reader-container')).not.toBeInTheDocument();
    expect(start).toHaveBeenCalledTimes(1);

    await advanceTime(1);
    expect(container.querySelector('#qr-reader-container')).toBeInTheDocument();
    await advanceTime(100);
    expect(start).toHaveBeenCalledTimes(2);
  });

  test('uses the saved return delay after reopening the app', async () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    const slider = screen.getByRole('slider', { name: 'Return delay' });
    expect(slider).toHaveValue('5');
    fireEvent.change(slider, { target: { value: '8' } });
    expect(screen.getByText('8 seconds')).toBeVisible();
    unmount();

    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('slider', { name: 'Return delay' })).toHaveValue('8');
    startScanning();
    await act(async () => onScan('ticket123'));
    await advanceTime(7999);
    expect(screen.getByRole('img', { name: 'Valid ticket' })).toBeInTheDocument();

    await advanceTime(1);
    expect(container.querySelector('#qr-reader-container')).toBeInTheDocument();
  });

  test('remembers when auto-return is turned off and still allows a manual return', async () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    const toggle = screen.getByRole('checkbox', { name: 'Auto-return to camera' });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(screen.getByRole('slider', { name: 'Return delay' })).toBeDisabled();
    unmount();

    render(<App />);
    startScanning();
    await act(async () => onScan('ticket789'));
    await advanceTime(6000);
    expect(screen.getByRole('img', { name: 'Invalid ticket' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to camera' }));
    await advanceTime(100);
    expect(start).toHaveBeenCalledTimes(2);
  });

  test('cancels the timer when returning manually', async () => {
    render(<App />);
    startScanning();
    await act(async () => onScan('ticket123'));
    await advanceTime(4000);
    fireEvent.click(screen.getByRole('button', { name: 'Back to camera' }));
    await advanceTime(100);

    await act(async () => onScan('ticket789'));
    await advanceTime(1000);
    expect(screen.getByRole('img', { name: 'Invalid ticket' })).toBeInTheDocument();
  });
});
