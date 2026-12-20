# Model Viewer 3D

A Foundry VTT journal page type that shows a 3D model, where every user moves the view on their own.
Terms are in English (they name things in the code), with the Portuguese term the orchestrator uses.

## Language

**3D model page** (pt-BR: _página de modelo 3D_):
A journal page of this module's own type that shows one 3D model, together with its **initial view**.
_Avoid_: model page, 3D page, viewer page

**Initial view** (pt-BR: _vista inicial_):
The optional camera framing a GM saves on a **3D model page**; the only camera that is ever stored. Without one,
the page uses **automatic framing**.
_Avoid_: default camera, saved camera, GM camera

**Automatic framing** (pt-BR: _enquadramento automático_):
The view computed from the model's size that a **3D model page** uses when it has no **initial view**.
_Avoid_: auto-frame, default view, fit view

**Local camera** (pt-BR: _câmera local_):
The camera each user moves on their own screen while looking at a **3D model page**; never stored or shared.
_Avoid_: user camera, client camera, current camera

**Viewer** (pt-BR: _visualizador_):
The 3D display area inside a **3D model page** where a user looks at the model with their **local camera**.
_Avoid_: canvas, player, preview

**Active viewer** (pt-BR: _visualizador ativo_):
A **viewer** that currently holds a WebGL context; a client keeps at most a fixed number of them at once.
_Avoid_: open viewer, loaded viewer

**Model window** (pt-BR: _janela do modelo_):
A resizable window that shows only the **viewer** of one **3D model page**, opened by a user for themselves ("open
in window") or by a GM for chosen players ("show to players"). Each user keeps their own **local camera** in it.
_Avoid_: popout, model popup, share window
