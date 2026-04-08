import { render, screen } from '@testing-library/react'
import { ToastProvider, useToast } from '../src/components/Toast'

// Mock component to test Toast
const TestComponent = () => {
  const { success, error, warning, info } = useToast()

  return (
    <div>
      <button onClick={() => success('Success message')} data-testid="success-btn">
        Success
      </button>
      <button onClick={() => error('Error message')} data-testid="error-btn">
        Error
      </button>
      <button onClick={() => warning('Warning message')} data-testid="warning-btn">
        Warning
      </button>
      <button onClick={() => info('Info message')} data-testid="info-btn">
        Info
      </button>
    </div>
  )
}

const renderWithToast = (ui: React.ReactElement) => {
  return render(<ToastProvider>{ui}</ToastProvider>)
}

describe('Toast Component', () => {
  it('renders children correctly', () => {
    renderWithToast(<div>Test Content</div>)
    expect(screen.getByText('Test Content')).toBeInTheDocument()
  })

  it('shows success toast', async () => {
    renderWithToast(<TestComponent />)

    const successBtn = screen.getByTestId('success-btn')
    successBtn.click()

    await screen.findByText('Success message')
    expect(screen.getByText('Success message')).toBeInTheDocument()
  })

  it('shows error toast', async () => {
    renderWithToast(<TestComponent />)

    const errorBtn = screen.getByTestId('error-btn')
    errorBtn.click()

    await screen.findByText('Error message')
    expect(screen.getByText('Error message')).toBeInTheDocument()
  })

  it('shows warning toast', async () => {
    renderWithToast(<TestComponent />)

    const warningBtn = screen.getByTestId('warning-btn')
    warningBtn.click()

    await screen.findByText('Warning message')
    expect(screen.getByText('Warning message')).toBeInTheDocument()
  })

  it('shows info toast', async () => {
    renderWithToast(<TestComponent />)

    const infoBtn = screen.getByTestId('info-btn')
    infoBtn.click()

    await screen.findByText('Info message')
    expect(screen.getByText('Info message')).toBeInTheDocument()
  })

  it('auto-removes toast after duration', async () => {
    jest.useFakeTimers()

    renderWithToast(<TestComponent />)

    const successBtn = screen.getByTestId('success-btn')
    successBtn.click()

    await screen.findByText('Success message')
    expect(screen.getByText('Success message')).toBeInTheDocument()

    jest.advanceTimersByTime(3000)

    expect(screen.queryByText('Success message')).not.toBeInTheDocument()

    jest.useRealTimers()
  })

  it('manually removes toast', async () => {
    renderWithToast(<TestComponent />)

    const successBtn = screen.getByTestId('success-btn')
    successBtn.click()

    await screen.findByText('Success message')

    const closeButton = screen.getByLabelText('关闭')
    closeButton.click()

    expect(screen.queryByText('Success message')).not.toBeInTheDocument()
  })
})
