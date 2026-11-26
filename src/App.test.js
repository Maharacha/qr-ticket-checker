import { fireEvent, render, screen } from '@testing-library/react';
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
