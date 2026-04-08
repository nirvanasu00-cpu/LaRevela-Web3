import { describe, it, expect } from '@jest/globals'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ToastProvider, useToast } from '../components/Toast'

// Test component that uses Toast
const TestComponent = ({
  type,
  message
}: {
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}) => {
  const toast = useToast()

  return (
    <div>
      <button
        onClick={() => toast[type](message)}
        data-testid="show-toast"
      >
        Show Toast
      </button>
    </div>
  )
}

describe('Toast Component', () => {
  const renderWithProvider = (component: React.ReactElement) => {
    return render(
      <ToastProvider>
        {component}
      </ToastProvider>
    )
  }

  it('should display success toast', async () => {
    renderWithProvider(
      <TestComponent type="success" message="Success message" />
    )

    const button = screen.getByTestId('show-toast')
    fireEvent.click(button)

    // Wait for toast to appear
    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeInTheDocument()
    })
  })

  it('should display error toast', async () => {
    renderWithProvider(
      <TestComponent type="error" message="Error message" />
    )

    const button = screen.getByTestId('show-toast')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Error message')).toBeInTheDocument()
    })
  })

  it('should display warning toast', async () => {
    renderWithProvider(
      <TestComponent type="warning" message="Warning message" />
    )

    const button = screen.getByTestId('show-toast')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Warning message')).toBeInTheDocument()
    })
  })

  it('should display info toast', async () => {
    renderWithProvider(
      <TestComponent type="info" message="Info message" />
    )

    const button = screen.getByTestId('show-toast')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Info message')).toBeInTheDocument()
    })
  })
})
