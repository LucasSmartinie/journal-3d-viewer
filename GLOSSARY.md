# Model Viewer 3D

A Foundry VTT journal page type that shows a 3D model, where every user moves the view on their own.
Terms are in English (they name things in the code), with the Portuguese term the orchestrator uses.

## Language

**3D model page** (pt-BR: _página de modelo 3D_):
A journal page of this module's own type that shows one 3D model, together with its **initial view**.
_Avoid_: model page, 3D page, viewer page

**Initial view** (pt-BR: _vista inicial_):
The camera framing a GM saves on a **3D model page**; the only camera that is ever stored.
_Avoid_: default camera, saved camera, GM camera

**Local camera** (pt-BR: _câmera local_):
The camera each user moves on their own screen while looking at a **3D model page**; never stored or shared.
_Avoid_: user camera, client camera, current camera
