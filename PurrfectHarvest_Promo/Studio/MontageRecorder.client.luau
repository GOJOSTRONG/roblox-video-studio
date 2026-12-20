--!strict
-- Local in Studio only. Drives the shots; capture the viewport with Studio or OBS.
local run=game:GetService("RunService")
if not run:IsStudio() then return end
local rs=game:GetService("ReplicatedStorage")
local gui=game:GetService("StarterGui")
local input=game:GetService("UserInputService")
local prompts=game:GetService("ProximityPromptService")
local lights=game:GetService("Lighting")
local player=game:GetService("Players").LocalPlayer
local pg=player:WaitForChild("PlayerGui")
local tween=game:GetService("TweenService")
local root=workspace:WaitForChild("MontageScenes",15)
if not root then return end
local shared=rs:WaitForChild("SharedModules")::any
local cats=require(shared.CatModelBuilder)
local paw=require(shared.PurrfectPawVisuals)
local aurora=require(shared.FairyAurora)
local scenes: {any}={}
for _,f in root:GetChildren() do
 if f:IsA("Folder") and f.Name:match("^Scene%d+") and f:FindFirstChild("CameraStart") and f:FindFirstChild("CameraEnd") then table.insert(scenes,f) end
end
local function order(o: Instance): number return tonumber(o.Name:match("%d+")) or 0 end
table.sort(scenes,function(a,b) return if order(a)==order(b) then a.Name<b.Name else order(a)<order(b) end)
local session: any=nil
local index=1
local elapsed=0
local paused=false
local one=false
local V,C=Vector3.new,CFrame.new
local function quiet(fn: any,...: any) local ok,msg=pcall(fn,...) if not ok then warn("[Film] "..tostring(msg)) end end
local function hide(o: any)
 if session and (o:IsA("ScreenGui") or o:IsA("BillboardGui")) then
  if session.gui[o]==nil then session.gui[o]=o.Enabled end
  o.Enabled=false
  table.insert(session.connections,o:GetPropertyChangedSignal("Enabled"):Connect(function()
   if session and o.Enabled then o.Enabled=false end
  end))
 end
end
local function clearShot()
 local s=session
 if not s then return end
 for _,track in s.audio do quiet(function() track:Stop() end) end
 for _,track in s.tracks do quiet(function() track:Stop(0) track:Destroy() end) end
 for _,fx in s.bursts do quiet(function() fx:Clear() end) end
 if s.sky then quiet(aurora.clear) end
 s.sky=false s.top=nil s.pose=nil
 if s.props then s.props:Destroy() end
 if s.storage then s.storage:Destroy() end
 s.props=nil s.storage=nil
 s.audio={} s.tracks={} s.bursts={}
 lights.ClockTime=s.hour lights.ExposureCompensation=s.exposure
end
local function finish()
 local s=session
 if not s then return end
 run:UnbindFromRenderStep("PHMontage")
 quiet(clearShot)
 session=nil
 for _,v in s.connections do v:Disconnect() end
 for o,enabled in s.gui do if o.Parent then quiet(function() o.Enabled=enabled end) end end
 for k,v in s.core do quiet(function() gui:SetCoreGuiEnabled(k,v) end) end
 prompts.Enabled=s.prompts input.MouseIconEnabled=s.mouse
 local cam=workspace.CurrentCamera
 if cam and cam==s.cam then
  cam.FieldOfView=s.fov cam.CFrame=s.cf cam.Focus=s.focus
  if s.subject and s.subject.Parent then cam.CameraSubject=s.subject end
  cam.CameraType=s.kind
 end
 script:SetAttribute("Playing",false)
 script:SetAttribute("Paused",false)
 script:SetAttribute("Shot","")
end
local function launchCue(s: any,o: any)
 if o:IsA("ParticleEmitter") then
  o:Emit(o:GetAttribute("EmitCount") or 15)
  table.insert(s.bursts,o)
 elseif o:HasTag("MontagePlay") and (o:IsA("Sound") or o:IsA("AudioPlayer")) then
  if not o.IsPlaying then o:Play() table.insert(s.audio,o) end
 elseif o:IsA("Animation") and o:HasTag("MontagePlay") then
  local ref=o:FindFirstChild("Target")
  local model=if ref and ref:IsA("ObjectValue") then ref.Value else o:FindFirstAncestorOfClass("Model")
  local animator=model and model:FindFirstChildWhichIsA("Animator",true)
  if animator then local track=animator:LoadAnimation(o) track:Play() table.insert(s.tracks,track) end
 end
end
local function enter(i: number)
 clearShot()
 local s=session
 index=i elapsed=0
 local f=scenes[i]
 s.id=order(f)
 s.duration=math.max(.1,f:GetAttribute("Duration") or 3)
 s.a=f.CameraStart.CFrame s.b=f.CameraEnd.CFrame
 s.ease=if f:GetAttribute("Easing")=="Cubic" then Enum.EasingStyle.Cubic else Enum.EasingStyle.Sine
 s.cam.FieldOfView=f:GetAttribute("FieldOfView") or 55
 s.cam.CFrame=s.a
 s.cam.Focus=f:FindFirstChild("CameraTarget") and f.CameraTarget.CFrame or s.b*C(0,0,-10)
 local ref=f:FindFirstChild("SceneAssets") and f.SceneAssets:FindFirstChild("Props")
 s.props=if ref and ref:IsA("ObjectValue") and ref.Value then ref.Value:Clone() else Instance.new("Folder")
 s.storage=Instance.new("Folder")
 s.storage.Parent=rs
 s.props.Name="FilmPreview"
 s.props.Parent=workspace
 s.actors={} s.cues={}
 for _,o in s.props:GetChildren() do
  if o:IsA("Model") then table.insert(s.actors,{o=o,base=o:GetPivot(),scale=o:GetScale(),slot=o:GetAttribute("Slot"),stage=o:GetAttribute("Stage"),breed=o:GetAttribute("Breed")}) end
 end
 if s.id==7 then local hand,pose=paw.world() hand.Parent=s.props s.pose=pose end
 if s.id==9 then
  s.sky=true lights.ClockTime=0.4 lights.ExposureCompensation=.12
  quiet(aurora.show,false,true)
 end
 for _,parent in {s.props,f} do
  for _,o in parent:GetDescendants() do
   if o:IsA("ParticleEmitter") or o:HasTag("MontagePlay") then table.insert(s.cues,{item=o,time=o:GetAttribute("Delay") or 0}) end
  end
 end
 script:SetAttribute("Shot",f.Name)
end
local function draw(dt: number)
 local s=session
 if not s then return end
 if workspace.CurrentCamera~=s.cam or s.cam.CameraType~=Enum.CameraType.Scriptable then finish() return end
 if paused then return end
 elapsed+=math.min(dt,.1)*math.clamp(tonumber(script:GetAttribute("PlaybackRate")) or 1,.1,2)
 if elapsed>=s.duration then
  if one or index==#scenes then finish() return end
  local over=elapsed-s.duration
  enter(index+1) elapsed=over
 end
 local u=math.clamp(elapsed/s.duration,0,1)
 local a=tween:GetValue(u,s.ease,Enum.EasingDirection.InOut)
 s.cam.CFrame=s.a:Lerp(s.b,a)
 script:SetAttribute("ShotTime",elapsed)
 if script:GetAttribute("PortraitCapture")==true then
  local span=math.tan(math.rad((scenes[index]:GetAttribute("FieldOfView") or 55)*.5))
  s.cam.FieldOfView=math.deg(math.atan(span*486/864))*2
  s.cam.CFrame=s.cam.CFrame*CFrame.Angles(-math.atan(span*58/432),0,0)*CFrame.Angles(0,0,math.pi*.5)
 end
 for _,cue in s.cues do
  if not cue.played and cue.time<=elapsed then cue.played=true quiet(launchCue,s,cue.item) end
 end
 local id=s.id
 for _,v in s.actors do
  local o=v.o
  local visible=true
  if v.slot then visible=v.slot==math.min(5,1+math.floor(u*5)) end
  if v.stage and id==3 then visible=v.stage==math.min(7,1+math.floor(u*8)) end
  if id==1 then visible=if o.Name=="MeadowEgg" then u<.45 else u>=.45 end
  if id==4 then
   if o:GetAttribute("Plot")=="0_0" then visible=u<.23 end
   if o.Name=="Harvest" then visible=u>=.23 end
  end
  local dest=if visible then s.props else s.storage
  if o.Parent~=dest then o.Parent=dest end
  if not visible then continue end
  if o.Name=="MeadowEgg" then
   local j=math.sin(u*76)*(.09+u*.3)
   o:PivotTo(v.base*CFrame.Angles(0,j*.5,j))
   if u>.35 then
    if not s.top then s.top=o:GetPivot():ToObjectSpace(o.UpperShell.CFrame) end
    o.UpperShell.CFrame=o:GetPivot()*C(0,(u-.35)*11,0)*s.top*CFrame.Angles((u-.35)*4,0,0)
   end
  elseif o.Name=="Harvest" then
   o:PivotTo(v.base*C(0,1.05*math.sin((u-.23)*3.6),0)*CFrame.Angles(0,u*5,0))
  elseif v.breed then
   local press=(.5-.5*math.cos(u*math.pi*6))^2
   local pitch=if id==6 then press*.49 else 0
   local lift=if id==1 then math.sin(math.clamp((u-.45)*4,0,1)*math.pi)*.5 elseif id==7 then -.12*press else .034*math.sin(u*11)
   o:PivotTo(v.base*C(0,lift,0)*CFrame.Angles(-pitch,math.sin(u*6)*.085,0))
   cats.express(o,if id==7 then "Happy" else "Idle",elapsed,false)
   if id==7 then
    local h=o:FindFirstChild("Head",true)
    if h then s.pose(h.CFrame*C(0,h.Size.Y*.45,0),h.Size.X*.46,0,press,.18,math.sin(u*10)*.35,press) end
   end
  end
 end
end
local function frame(dt: number)
 local ok,err=pcall(draw,dt)
 if not ok then warn("[Film] "..tostring(err)) finish() end
end
local function start(i: number,preview: boolean)
 if session or not scenes[i] or input:GetFocusedTextBox() then return end
 local cam=workspace.CurrentCamera
 if not cam or cam.CameraType==Enum.CameraType.Scriptable then return end
 local s: any={cam=cam,fov=cam.FieldOfView,cf=cam.CFrame,focus=cam.Focus,kind=cam.CameraType,subject=cam.CameraSubject,
 mouse=input.MouseIconEnabled,prompts=prompts.Enabled,hour=lights.ClockTime,exposure=lights.ExposureCompensation,
 gui={},core={},connections={},tracks={},audio={},bursts={}}
 session=s paused=false one=preview
 local ok,err=pcall(function()
  for _,k in Enum.CoreGuiType:GetEnumItems() do
   if k~=Enum.CoreGuiType.All then
    local readable,enabled=pcall(function() return gui:GetCoreGuiEnabled(k) end)
    if readable then s.core[k]=enabled pcall(function() gui:SetCoreGuiEnabled(k,false) end) end
   end
  end
  for _,parent in {pg,workspace} do
   for _,o in parent:GetDescendants() do hide(o) end
   table.insert(s.connections,parent.DescendantAdded:Connect(hide))
  end
  prompts.Enabled=false input.MouseIconEnabled=false
  cam.CameraType=Enum.CameraType.Scriptable
  script:SetAttribute("Playing",true)
  enter(i) frame(0)
  if session then run:BindToRenderStep("PHMontage",Enum.RenderPriority.Camera.Value+5,frame) end
 end)
 if not ok then warn("[Film] "..tostring(err)) finish() end
end
local function command(action: string,n: number?)
 if action=="Start" then start(1,false)
 elseif action=="Abort" then finish()
 elseif action=="Preview" then finish() start(math.clamp(n or 1,1,#scenes),true)
 elseif action=="Pause" and session then
  paused=not paused script:SetAttribute("Paused",paused)
  for _,t in session.tracks do t:AdjustSpeed(if paused then 0 else 1) end
  for _,a in session.audio do if paused then if a:IsA("Sound") then a:Pause() else a:Stop() end elseif a:IsA("Sound") then a:Resume() else a:Play() end end
 end
end
local signal=Instance.new("BindableEvent")
signal.Name="Control" signal.Parent=script
signal.Event:Connect(command)
-- Observe even Studio-processed F9. Ctrl+B is independent of console focus.
input.InputBegan:Connect(function(key,used)
 local k=key.KeyCode
 local ctrl=input:IsKeyDown(Enum.KeyCode.LeftControl) or input:IsKeyDown(Enum.KeyCode.RightControl)
 if k==Enum.KeyCode.F9 or (ctrl and k==Enum.KeyCode.B) then finish() return end
 if input:GetFocusedTextBox() then return end
 if k==Enum.KeyCode.F8 or (ctrl and k==Enum.KeyCode.M) then command("Start")
 elseif not used and k==Enum.KeyCode.Space and session then command("Pause")
 elseif not used and (k==Enum.KeyCode.Left or k==Enum.KeyCode.Right) then command("Preview",index+(if k==Enum.KeyCode.Left then -1 else 1)) end
end)
player.CharacterRemoving:Connect(finish)
script.Destroying:Connect(finish)
-- Warm local mesh and texture caches before capture.
task.spawn(function()
 local props=rs:FindFirstChild("MontageProps")
 if props then quiet(function() game:GetService("ContentProvider"):PreloadAsync({props}) end) end
 script:SetAttribute("Preloaded",true)
end)
script:SetAttribute("Ready",true)
