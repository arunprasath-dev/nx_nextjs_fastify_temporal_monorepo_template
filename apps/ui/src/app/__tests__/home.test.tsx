import { render } from '@testing-library/react';
import { describe, it, expect } from '@jest/globals';
import Home from '../page';

describe('Home page', () => {
  it('renders without crashing', () => {
    const { container } = render(<Home />);
    expect(container).toBeTruthy();
  });
});
