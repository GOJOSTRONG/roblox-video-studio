# Purrfect Harvest • Sprout & Purr

The public game was left unchanged. This production kit uses Purrfect Harvest Studio draft 997, place 106334901136213. The recording place is a local film set. It includes the map, visual modules and staged versions of gameplay actions. It has no production save, inventory or reward handlers.

## View the trailer

- Video/PurrfectHarvest_Shorts_30s.mp4 contains the edited Short with icons, original instrumental music, synthesized game sounds and a title.
- Video/PurrfectHarvest_Clean_30s.mp4 contains the same vertical footage without music, titles or post-production overlays.
- Video/Trailer_Cover.png is a frame from the end shot.
- Studio's native recorder reported insufficient graphics memory. The take uses FFmpeg window capture with an isolated viewport rotated for portrait recording, then crops and rotates it back. The 486 × 864 source is cropped to 468 × 832 to remove the Roblox control, then enlarged for the 1080 × 1920 delivery. The timeline uses 60 fps with repeated frames where capture and simulation rates varied.

## Film again

Open Studio/PurrfectHarvest_Montage.rbxl in Studio. Choose a portrait viewport and press F5 for a client test. Click the viewport. Wait for the visual assets to load. Start a viewport recording in OBS, then press Ctrl+M or F8. Abort with Ctrl+B or F9. F8 and F9 have built-in Studio and console uses, so the Ctrl combinations are the dependable controls. Left and right preview shots. Space pauses the camera and scripted motion. Ambient particles and the aurora continue to move. Playback ends after ten shots. Recording and file encoding are external.

The local director also accepts client commands through the BindableEvent under the running LocalScript.

```lua
local rec = game.Players.LocalPlayer.PlayerScripts.MontageRecorder
task.delay(.25, function()
    rec.Control:Fire("Preview", 7)
end)
```

Use Start, Pause, Preview with a number, or Abort. PlaybackRate defaults to 1. The recorded take used 0.5. PortraitCapture defaults to false. It is only for the rotated 1024 × 486 production viewport.

## Change a shot

Edit the numbered folders in Workspace.MontageScenes. Rotate and move CameraStart and CameraEnd to set the camera views. CameraTarget supplies focus. Duration is in seconds. FieldOfView is in degrees. Easing accepts Sine or Cubic. Each scene's SceneAssets.Props points at models under ReplicatedStorage.MontageProps. The director clones the active group and disposes of it on exit. Location references point at fixed map scenery. Scenes 1–10 have custom choreography keyed by number. Use Scene11 and above for additional independent shots.

Place effect emitters in a shot or in its props. Set numeric attributes EmitCount and Delay for one-shot playback. Tag Sound, AudioPlayer or Animation objects MontagePlay. Parent each animation to its rig or add a Target ObjectValue pointing at a model containing an Animator. The example shots use the game's procedural poses. Music and synchronized game effects are mixed in the MP4.

In Edit mode, paste Studio/AssetManifestLogger.luau in the Command Bar to print a fresh report. A ModuleScript version is included in ReplicatedStorage. The manifest counts unique references per scene, including referenced prop groups. Source IDs do not prove authorship or permission. Keep the shooting place private.

## Files for editors

Use Manifests/Sprites.csv or Sprites.json for per-image source files, sheet names and pixel coordinates, measured from the upper-left. Tiles are 512 × 512. The originals retain their available native dimensions. The atlas is still artwork, so animated mutation effects may vary from the stills. Source files for the score, graphics and editing are in Tools. The full workspace includes the raw take for the rebuild command below. The portable ZIP omits raw footage and development dependencies. The video files are delivered separately.

```powershell
& .\Tools\finish.ps1 -Name Take3 -Cuts @(203,385,596,844,1049,1232,1412,1601,1819,2010,2189)
```

