import { describe, test, expect, beforeAll } from 'vitest'
import { setDocument, MU } from './setup.js'

beforeAll(setDocument)

/** The selection state with the selection marked by '|' (or a pair of them) in `html`. */
function stateIn(html) {
    MU.setTestHTML(html, '|')
    return JSON.parse(MU.getSelectionState())
}

const IMG = '<img src="a.png" alt="a">'
const LINKED_IMG = '<a href="https://example.com">' + IMG + '</a>'
const TABLE = '<table><tbody><tr><td><p>c|ell</p></td><td><p>two</p></td></tr></tbody></table>'

describe('an image is the selection only when nothing else is selected with it', () => {
    test('a range of text around one image is not an image selection', () => {
        const state = stateIn(`<p>|before ${IMG} after</p><p>more|</p>`)
        expect(state.src).toBeUndefined()
        expect(state.disabled).not.toContain('image')
    })

    test('a range across blocks containing one image is not an image selection', () => {
        expect(stateIn(`<h2>|Title</h2><p>${IMG}</p><p>tail|</p>`).src).toBeUndefined()
    })

    test('a range that is exactly the image is an image selection', () => {
        const state = stateIn(`<p>before |${IMG}| after</p>`)
        expect(state.src).toBe('a.png')
    })
})

describe('a link is the selection only when the whole selection is linked', () => {
    test('a range of text around one linked image does not report the link', () => {
        const state = stateIn(`<p>|before ${LINKED_IMG} after|</p>`)
        expect(state.href).toBeUndefined()
    })

    test('a range that is exactly a linked image reports the link', () => {
        expect(stateIn(`<p>before |${LINKED_IMG}| after</p>`).href).toBe('https://example.com')
    })
})

describe('a table is the selection only when the selection is inside it', () => {
    test('a caret in a cell is in the table', () => {
        expect(stateIn(`<p>top</p>${TABLE}`).table).toBe(true)
    })

    test('a range inside the table is in the table', () => {
        expect(stateIn(TABLE.replace('c|ell', '|cell').replace('two', 'tw|o')).table).toBe(true)
    })

    test('a range from before the table into it is not in the table', () => {
        const html = `<p>to|p</p>${TABLE.replace('c|ell', 'cell').replace('two', 't|wo')}`
        expect(stateIn(html).table).toBeFalsy()
    })

    test('a range from the table to after it is not in the table', () => {
        const html = `${TABLE.replace('c|ell', 'cell').replace('two', 'tw|o')}<p>ta|il</p>`
        expect(stateIn(html).table).toBeFalsy()
    })

    test('a range across text on both sides of a table is not in the table', () => {
        const html = `<p>t|op</p>${TABLE.replace('c|ell', 'cell')}<p>ta|il</p>`
        expect(stateIn(html).table).toBeFalsy()
    })
})
