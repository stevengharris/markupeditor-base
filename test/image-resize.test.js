import { describe, test, expect, vi, afterEach } from 'vitest'
import { DOMParser as PMDOMParser } from 'prosemirror-model'
import { EditorState, NodeSelection } from 'prosemirror-state'
import { EditorView } from 'prosemirror-view'
import { schema } from '../src/schema/index.js'
import { ImageView } from '../src/nodeview/imageview.js'

const active = vi.hoisted(() => ({ view: null }))
const stateChanged = vi.hoisted(() => vi.fn())

vi.mock('../src/markup.js', () => ({ selectionChanged: () => {}, stateChanged }))
vi.mock('../src/registry.js', async (importOriginal) => ({
    ...await importOriginal(),
    activeView: () => active.view,
    activeDocument: () => document
}))

const HTML = '<p>Above</p><p><img src="large.png" width="1600" height="800"></p>'

let view, container, host

/** The position and node of the only image in the document. */
function image() {
    let found
    view.state.doc.descendants((node, pos) => { if (node.type.name === 'image') found = { node, pos } })
    return found
}

function size() {
    const { width, height } = image().node.attrs
    return [Number(width), Number(height)]
}

/** The <img> in the view, laid out `displayed` pixels wide, as when CSS max-width limits it. */
function loadedImageElement(displayed) {
    const img = container.querySelector('img[src="large.png"]')
    img.dispatchEvent(new Event('load'))
    Object.defineProperty(img, 'clientWidth', { value: displayed, configurable: true })
    return img
}

/** Create the view, optionally inside a shadow root as in the web component. */
function setup({ shadow = false } = {}) {
    const dom = document.createElement('div')
    dom.innerHTML = HTML
    const doc = PMDOMParser.fromSchema(schema).parse(dom)
    host = document.body.appendChild(document.createElement('div'))
    const root = shadow ? host.attachShadow({ mode: 'open' }) : host
    container = root.appendChild(document.createElement('div'))
    view = new EditorView(container, {
        state: EditorState.create({ doc, schema }),
        nodeViews: { image: (node, view, getPos) => new ImageView(node, view, getPos) }
    })
    active.view = view
}

function selectImage() {
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, image().pos)))
}

function mouse(target, type, x, y) {
    const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y }
    target.dispatchEvent(new MouseEvent(type, init))
}

/** Drag a handle, the lower-right one by default, by (dx, dy). */
function drag(dx, dy, corner = 'se') {
    const handle = container.querySelector(`.resize-handle-${corner}`)
    mouse(handle, 'mousedown', 500, 500)
    if (dx || dy) mouse(document, 'mousemove', 500 + dx, 500 + dy)
    mouse(document, 'mouseup', 500 + dx, 500 + dy)
}

function touch(type, ...points) {
    const event = new Event(type, { bubbles: true, cancelable: true })
    event.changedTouches = points.map(([identifier, pageX, pageY]) => ({ identifier, pageX, pageY }))
    document.dispatchEvent(event)
}

afterEach(() => {
    stateChanged.mockClear()
    view.destroy()
    host.remove()
})

describe('Image resizing', () => {

    test('applies to the image after text is typed above it', () => {
        setup()
        view.dispatch(view.state.tr.insertText(' and more', 6))
        loadedImageElement(1600)
        selectImage()
        drag(-100, 0)
        expect(size()).toEqual([1500, 750])
    })

    test('starts from the displayed size when the image is displayed narrower than its width', () => {
        setup()
        loadedImageElement(600)
        selectImage()
        drag(-100, 0)
        expect(size()).toEqual([500, 250])
    })

    test('keeps the size when an image already filling the available width is dragged larger', () => {
        setup()
        const img = loadedImageElement(600)
        selectImage()
        drag(100, 0)
        expect(size()).toEqual([1600, 800])
        expect(img.getAttribute('width')).toBe('1600')
    })

    test('keeps the size when a displayed-narrower image is clicked without dragging', () => {
        setup()
        loadedImageElement(600)
        selectImage()
        drag(0, 0)
        expect(size()).toEqual([1600, 800])
    })

    test('grows an image that is displayed at its width', () => {
        setup()
        loadedImageElement(1600)
        selectImage()
        drag(100, 0)
        expect(size()).toEqual([1700, 850])
    })

    test('reports a change after the size changes', () => {
        setup()
        loadedImageElement(1600)
        selectImage()
        drag(-100, 0)
        expect(stateChanged).toHaveBeenCalledExactlyOnceWith(view)
    })

    test.each([
        ['clicked without dragging', 0],
        ['dragged larger while filling the available width', 100]
    ])('reports no change when the image is %s', (_, dx) => {
        setup()
        loadedImageElement(600)
        selectImage()
        const doc = view.state.doc
        drag(dx, 0)
        expect(stateChanged).not.toHaveBeenCalled()
        expect(view.state.doc).toBe(doc)
    })

    test.each([
        ['nw', 100, 50],
        ['ne', -100, 50],
        ['sw', 100, -50],
        ['se', -100, -50]
    ])('shrinks when the %s handle is dragged inward in a shadow root', (corner, dx, dy) => {
        setup({ shadow: true })
        loadedImageElement(1600)
        selectImage()
        drag(dx, dy, corner)
        expect(size()).toEqual([1500, 750])
    })

    test('pinches from the displayed size when the image is displayed narrower than its width', () => {
        setup()
        loadedImageElement(600)
        selectImage()
        touch('touchstart', [1, 100, 100])
        touch('touchstart', [2, 500, 100])
        touch('touchmove', [1, 100, 100])       // Starts the pinch at a distance of 400
        touch('touchmove', [2, 400, 100])       // 100 closer
        touch('touchend', [2, 400, 100])
        expect(size()).toEqual([500, 250])
        expect(stateChanged).toHaveBeenCalledExactlyOnceWith(view)
    })
})
