import { describe, test, expect, beforeAll } from 'vitest'
import { setDocument, MU } from './setup.js'

beforeAll(setDocument)

/** The commands the selection state reports as not applying, with the caret at '|' in `html`. */
function disabledIn(html) {
    MU.setTestHTML(html, '|')
    return JSON.parse(MU.getSelectionState()).disabled
}

describe('selection state lists the commands that do not apply', () => {
    test('a caret in a paragraph', () => {
        const disabled = disabledIn('<p>hel|lo</p>')
        expect(disabled).toContain('outdent')
        expect(disabled).toContain('tableEdit')
        expect(disabled).not.toContain('bold')
        expect(disabled).not.toContain('link')
    })

    test('a caret in a code block', () => {
        const disabled = disabledIn('<pre><code>le|t x</code></pre>')
        for (const name of ['bold', 'italic', 'code', 'link', 'image']) expect(disabled).toContain(name)
    })

    test('undo and redo are in the list, rather than separate flags', () => {
        MU.setTestHTML('<p>hel|lo</p>', '|')
        const state = JSON.parse(MU.getSelectionState())
        expect(state.canundo).toBeUndefined()
        expect(state.canredo).toBeUndefined()
        expect(state.disabled).toContain('undo')
    })
})
