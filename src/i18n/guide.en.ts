import type { GuideContent } from './guide'

export const guideEn: GuideContent = {
  eyebrow: 'Guide',
  h1: 'Learn Reverie, step by step.',
  lead: 'Everything from starting a board and finding photos to cutting your own stickers and exporting print-ready files. No account needed — everything stays on this device.',
  toc: 'Contents',
  openEditor: 'Create a board',
  stepLabel: 'Step',
  whenLabel: 'When',
  tipLabel: 'Tip',
  backToTop: 'Back to top',
  sections: [
    {
      id: 'start',
      icon: 'board',
      title: 'Getting started',
      intro: 'There are three ways to start a board. Whichever you choose, everything can be changed later.',
      cards: [
        {
          icon: 'board',
          title: 'Start from a template',
          steps: ['Open Templates from the menu.', 'Click “Use this template” on the one you like.', 'Swap the sample photos and words for your own dreams.'],
          tip: '“Surprise me” opens a random template with fresh photos every time.',
        },
        {
          icon: 'sparkle',
          title: 'Start with Smart Layout',
          steps: ['On the Templates page, click “Compose with my photos”.', 'Upload your photos and pick a style.', 'Press “Shuffle” until you like it, then click “Use this layout”.'],
        },
        {
          icon: 'save',
          title: 'Saving and language',
          steps: [
            'Every change is saved to this device automatically; the top bar shows “Saved”.',
            'Come back to your boards any time from My Boards.',
            'Switch language with the EN / TR buttons in the menu or at the bottom left of the editor.',
          ],
        },
      ],
    },
    {
      id: 'photos',
      icon: 'photo',
      title: 'Adding and finding photos',
      intro: 'The Photos tab on the left of the editor has three sources: your own photos, image search and a curated library.',
      cards: [
        {
          icon: 'photo',
          title: 'Add your own photos',
          steps: ['Click “Upload photos” or drop files straight onto the canvas.', 'Uploads are kept under “Your photos” — click one to use it again.'],
          tip: 'Your photos are never sent to a server; they stay in this browser.',
        },
        {
          icon: 'search',
          title: 'Search for images',
          steps: [
            'Type what you’re looking for, for example “sunset sea”.',
            'Click a result to add it to the board, or drag it to where you want it on the canvas.',
            'Use the ⤢ button on a result for a large preview with the creator, source and licence.',
          ],
          tip: 'Short, concrete words work best.',
        },
        {
          icon: 'help',
          title: 'Sources and licences',
          steps: [
            'Search covers openly licensed images on Openverse and Wikimedia Commons.',
            'The creator, source and licence are saved with every image you add.',
            'Use “All sources” to pick one source, and the shape menu for portrait, landscape or square images.',
          ],
        },
      ],
    },
    {
      id: 'stickers',
      icon: 'sticker',
      title: 'Sticker maker',
      intro: 'Cut a person, pet or object out of a photo and turn it into a bordered sticker, or make a badge from words and emoji. It all runs in your browser; your photos never leave your device.',
      recipe: {
        title: 'Fastest way: a photo sticker in 30 seconds',
        steps: [
          'Select a photo on the board and press “Make a sticker” on the right.',
          'With Smart select on, tap the object you want once.',
          'Tidy the edges with Erase and Restore.',
          'Finish with “Replace the photo” or “Add to board”.',
        ],
      },
      cards: [
        {
          icon: 'sticker',
          title: 'Open the maker',
          steps: [
            'Press “From a photo” or “From text” at the top of the Stickers tab.',
            'Or select a photo on the board and click “Make a sticker” in the right panel.',
            'Starting from a photo, you can upload a new one or pick one from the board or your earlier uploads.',
          ],
        },
        {
          icon: 'sparkle',
          title: 'Smart select',
          when: 'To pick out a person, animal or object from a busy background.',
          steps: [
            'Tap once in the middle of what you want to keep.',
            'If a part is missing, tap it too while “Add” is selected.',
            'If too much is selected, switch to “Remove” and tap that area.',
          ],
          tip: 'The first time, smart select takes a few seconds to load; after that it’s instant.',
        },
        {
          icon: 'wand',
          title: 'Magic wand',
          when: 'For plain or softly graded backgrounds (studio shots, sky, walls).',
          steps: [
            'Tap the background you want gone; that spot and every touching pixel of a similar colour is removed.',
            'Tap any background that’s left.',
            'Raise “Colour tolerance” if too little is removed, lower it if too much goes.',
          ],
        },
        {
          icon: 'lasso',
          title: 'Lasso',
          when: 'To roughly outline the part you want to keep.',
          steps: ['Draw around the area you want to keep with your finger or mouse.', 'When you let go, everything outside the line is removed.'],
          tip: 'A rough lasso followed by a little erasing is often the quickest route.',
        },
        {
          icon: 'eraser',
          title: 'Erase and Restore',
          when: 'To clean up edges and fix small mistakes.',
          steps: [
            'Paint over anything you don’t want with Erase.',
            'Paint back anything removed by mistake with Restore.',
            'Use a small “Brush size” for detail and a large one for big areas.',
          ],
          tip: 'Removed areas stay faintly visible, so you can see what to bring back.',
        },
        {
          icon: 'shapes',
          title: 'Shape',
          when: 'To cut the photo as a circle, heart, star or badge.',
          steps: [
            'Pick circle, oval, rounded, heart, star or badge.',
            'Tap or drag on the photo to place the shape.',
            'Make it bigger or smaller with “Shape size”.',
          ],
          tip: 'Shapes combine with the other tools: cut the object out first, then frame it in a heart.',
        },
        {
          icon: 'text',
          title: 'Badge from text',
          steps: [
            'Switch the maker to “Text & emoji”.',
            'Type your words and pick an emoji if you like.',
            'Choose a shape (or “Text only”), a font and the colours.',
          ],
          tip: '“Text only” is perfect for die-cut word stickers with a white border.',
        },
        {
          icon: 'finish',
          title: 'Finish, save and reuse',
          steps: [
            'Set the cut border’s thickness with “White border” and its colour with “Border colour”; slide it to zero for no border.',
            '“Soft shadow” makes the sticker look lifted off the paper.',
            'Every sticker you save is kept under “My stickers” in the Stickers tab — drag it in to use it again.',
            'On the board a sticker moves, resizes, rotates and exports like any image.',
          ],
        },
      ],
    },
    {
      id: 'edit',
      icon: 'edit',
      title: 'Editing',
      intro: 'Everything on the board can be selected, moved and changed. The settings for what you select appear in the right panel.',
      cards: [
        {
          icon: 'edit',
          title: 'Move, resize, rotate',
          steps: [
            'Click and drag an item to move it; resize from the corners and rotate with the handle on top.',
            'Shift-click to select several items, or drag a selection box from an empty spot.',
            'Alignment guides help you line items up with each other and the centre of the board.',
          ],
        },
        {
          icon: 'photo',
          title: 'Make photos beautiful',
          steps: [
            'Double-click a photo or press “Crop” to reposition it inside its frame.',
            'Pick a mask (circle, arch…), a frame (polaroid, border) and filters in the right panel.',
            'Fine-tune brightness, contrast, warmth and shadow with the sliders.',
          ],
        },
        {
          icon: 'layers',
          title: 'Layers and shortcuts',
          steps: [
            'Reorder, hide or lock items in the Layers tab.',
            '⌘Z / ⇧⌘Z undo and redo; ⌘D duplicates; ⌫ deletes.',
            'Nudge with the arrow keys (×10 with Shift). Hold Space and drag to move around the canvas.',
          ],
        },
      ],
    },
    {
      id: 'export',
      icon: 'download',
      title: 'Export and print',
      intro: 'The “Export” button at the top right prepares your board for wherever you’ll use it.',
      cards: [
        {
          icon: 'download',
          title: 'Pick a format',
          steps: [
            'Choose Instagram (portrait, square, story), Pinterest, a phone or desktop wallpaper, or A4 / A3 print.',
            '“Adaptive” rearranges items for the new format; “Fit” shows the whole board; “Fill” crops edge to edge.',
            'Drag the preview to adjust the position.',
          ],
        },
        {
          icon: 'save',
          title: 'File type',
          steps: [
            'Choose PNG or JPG for screens and social media.',
            'Choose PDF for print; you can set the print quality (DPI) and margins.',
            'Photos, text and stickers are rendered at full resolution in the downloaded file.',
          ],
        },
      ],
    },
    {
      id: 'faq',
      icon: 'help',
      title: 'Questions',
      intro: 'A few things you might wonder about.',
      cards: [],
    },
  ],
  faq: [
    {
      q: 'Where are my boards stored?',
      a: 'In this browser’s own storage. There’s no account or server. If you clear the browser’s site data your boards go too, so export the important ones as a backup.',
    },
    {
      q: 'Can I open them on another device?',
      a: 'For now, boards live only in the browser where you made them. To use one elsewhere, export it as PNG or PDF.',
    },
    {
      q: 'Why does smart select take a moment the first time?',
      a: 'To process photos on your device, a small AI model (about 20 MB) is loaded once. After that there’s no wait.',
    },
    {
      q: 'I see “This photo can’t be edited here”.',
      a: 'Some web images can’t be edited for security reasons. Save the photo to your device and add it with “Upload”.',
    },
    {
      q: 'Can I use images I added from search?',
      a: 'Results are openly licensed images, and the licence and creator are saved with each one. If you publish your board, it’s good practice to credit them.',
    },
  ],
}
