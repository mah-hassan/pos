import React from 'react'

/**
 * Reusable modal wrapper component
 */
interface ModalWrapperProps {
  isOpen: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl'
}

export function ModalWrapper({
  isOpen,
  title,
  onClose,
  children,
  maxWidth = 'md'
}: ModalWrapperProps): React.ReactElement | null {
  if (!isOpen) return null

  const maxWidthClass = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl'
  }[maxWidth]

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={`bg-white rounded-lg shadow-xl w-full ${maxWidthClass} mx-4`}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 transition-colors">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/**
 * Reusable form input component
 */
interface FormInputProps {
  label: string
  type?: 'text' | 'number'
  value: string | number
  onChange: (value: string) => void
  disabled?: boolean
  placeholder?: string
  error?: string
}

export function FormInput({
  label,
  type = 'text',
  value,
  onChange,
  disabled = false,
  placeholder,
  error
}: FormInputProps): React.ReactElement {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
          error ? 'border-red-300' : 'border-gray-300'
        } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

/**
 * Reusable button component
 */
interface ButtonProps {
  children: React.ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
  className?: string
}

export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = ''
}: ButtonProps): React.ReactElement {
  const variantClasses = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'border border-gray-300 hover:bg-gray-50 text-gray-700',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
  }[variant]

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses} ${className}`}
    >
      {children}
    </button>
  )
}

/**
 * Reusable info card component
 */
interface InfoCardProps {
  label: string
  value: string | number
  variant?: 'blue' | 'green' | 'orange' | 'red'
}

export function InfoCard({ label, value, variant = 'blue' }: InfoCardProps): React.ReactElement {
  const variantClasses = {
    blue: 'bg-blue-50 text-blue-900',
    green: 'bg-green-50 text-green-900',
    orange: 'bg-orange-50 text-orange-900',
    red: 'bg-red-50 text-red-900'
  }[variant]

  return (
    <div className={`p-3 rounded-lg ${variantClasses}`}>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  )
}

/**
 * Reusable error message component
 */
interface ErrorMessageProps {
  message: string
}

export function ErrorMessage({ message }: ErrorMessageProps): React.ReactElement {
  return (
    <div className="p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
      {message}
    </div>
  )
}
