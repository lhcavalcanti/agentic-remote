// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addComputer, reconnectComputer, removeComputer, replaceComputer } from '../api'
import { ComputersBody } from './ComputersDialog'

vi.mock('../api', () => ({ addComputer: vi.fn(), reconnectComputer: vi.fn(), removeComputer: vi.fn(), replaceComputer: vi.fn() }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const computer = { id: 'node', name: 'Build node', isLocal: false, online: true, version: '1.54.0', baseUrl: 'https://node.example.test', lifecycleGeneration: 'old-generation' }

describe('computer management body', () => {
  it('embeds status, checks connection, pairs and confirms removal', async () => {
    vi.mocked(addComputer).mockResolvedValue(computer)
    vi.mocked(removeComputer).mockResolvedValue()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const onAdded = vi.fn()
    const onRemoved = vi.fn()
    const onCheckConnection = vi.fn().mockResolvedValue([computer])
    render(<ComputersBody computers={[computer]} onAdded={onAdded} onReconnected={vi.fn()} onRemoved={onRemoved} onCheckConnection={onCheckConnection} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Online · Node · Version 1.54.0')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Check connection' }))
    await screen.findByText('Build node: Online')
    expect(onCheckConnection).toHaveBeenCalledOnce()
    expect(onAdded).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Node URL'), { target: { value: 'https://node.example.test' } })
    fireEvent.change(screen.getByLabelText('Pairing token'), { target: { value: 'fictional-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add computer' }))
    await waitFor(() => expect(addComputer).toHaveBeenCalledWith({ baseUrl: 'https://node.example.test', token: 'fictional-token', name: undefined }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Build node' }))
    expect(removeComputer).toHaveBeenCalledWith('node', 'old-generation')
    await waitFor(() => expect(onRemoved).toHaveBeenCalledWith('node', 'old-generation'))
  })

  it('separates reconnect from confirmed replacement', async () => {
    vi.mocked(reconnectComputer).mockResolvedValue(computer)
    vi.mocked(replaceComputer).mockResolvedValue({ ...computer, name: 'Replacement' })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const onAdded = vi.fn()
    const onReconnected = vi.fn()
    const onReplaced = vi.fn()
    render(<ComputersBody computers={[computer]} onAdded={onAdded} onReconnected={onReconnected} onReplaced={onReplaced} onRemoved={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Reconnect' }))
    await waitFor(() => expect(onReconnected).toHaveBeenCalledWith(computer))
    expect(reconnectComputer).toHaveBeenCalledWith('node')
    expect(onAdded).not.toHaveBeenCalled()
    expect(replaceComputer).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    fireEvent.change(screen.getByLabelText('Replacement pairing token'), { target: { value: 'new-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm replacement' }))
    await waitFor(() => expect(replaceComputer).toHaveBeenCalledWith('node', {
      baseUrl: 'https://node.example.test', token: 'new-token', name: 'Build node',
      expectedLifecycleGeneration: computer.lifecycleGeneration,
    }))
    expect(onReplaced).toHaveBeenCalledWith('node', expect.objectContaining({ name: 'Replacement' }))
  })

  it('requires reopening Replace after another tab changes the pairing', () => {
    vi.mocked(replaceComputer).mockClear()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const props = { onAdded: vi.fn(), onReconnected: vi.fn(), onRemoved: vi.fn() }
    const { rerender } = render(<ComputersBody {...props} computers={[computer]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    fireEvent.change(screen.getByLabelText('Replacement pairing token'), { target: { value: 'new-token' } })
    rerender(<ComputersBody {...props} computers={[{ ...computer, lifecycleGeneration: 'new-generation' }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Confirm replacement' }))
    const form = screen.getByRole('button', { name: 'Confirm replacement' }).closest('form')!
    expect(within(form).getByRole('alert')).toHaveTextContent(/Open Replace again/i)
    expect(confirm).not.toHaveBeenCalled()
    expect(replaceComputer).not.toHaveBeenCalled()
  })

  it('announces a refused replacement inside the confirmation form', async () => {
    vi.mocked(replaceComputer).mockRejectedValueOnce(new Error('Replacement authentication failed'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<ComputersBody computers={[computer]} onAdded={vi.fn()} onReconnected={vi.fn()} onRemoved={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    const token = screen.getByLabelText('Replacement pairing token')
    fireEvent.change(token, { target: { value: 'new-token' } })
    const submit = screen.getByRole('button', { name: 'Confirm replacement' })
    fireEvent.click(submit)
    expect(await within(submit.closest('form')!).findByRole('alert')).toHaveTextContent('Replacement authentication failed')
    expect(token).toHaveValue('new-token')
  })

  it('announces a refused reconnect beside the action on the affected computer', async () => {
    const other = { ...computer, id: 'other', name: 'Other node' }
    vi.mocked(reconnectComputer).mockRejectedValueOnce(new Error('Could not reconnect'))
    render(<ComputersBody computers={[computer, other]} onAdded={vi.fn()} onReconnected={vi.fn()} onRemoved={vi.fn()} />)
    const [reconnect, otherReconnect] = screen.getAllByRole('button', { name: 'Reconnect' })
    fireEvent.click(reconnect)
    expect(await within(reconnect.parentElement!).findByRole('alert')).toHaveTextContent('Could not reconnect')
    expect(within(otherReconnect.parentElement!).queryByRole('alert')).not.toBeInTheDocument()
  })

})
