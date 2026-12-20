-- In a local Studio client, call atlasPage(page, 0) then atlasPage(page, 1).
local rs=game.ReplicatedStorage
local m=rs.SharedModules
local builder=require(m.CatModelBuilder)
local function list(o)
 local t={}
 for _,a in o:GetChildren() do table.insert(t,a.Name) end table.sort(t)
 return t
end
local entries,create={},{}
local function add(folder,name,fn,angle)
 table.insert(entries,{folder=folder,name=name,angle=angle or 0})
 table.insert(create,fn)
end
local db=require(m.CatDatabase)
local names={}
for k in db.Breeds do table.insert(names,k) end table.sort(names)
for _,k in names do add("Cats",db.Breeds[k].DisplayName,function()return builder.build(k,"Kitten",{},"Normal")end,12) end
for _,k in {"Golden","Rainbow","Glitch","Void","Cosmic"} do add("Mutations",k,function()return builder.build("Tabby","Kitten",{},k)end,12) end
for _,k in list(rs.EggTierAssets) do add("Eggs",k,function()return rs.EggTierAssets[k]:Clone()end,14) end
add("Tools","tool_shovel",function() return require(m.ItemModelBuilder).build("tool_shovel",{}) end,24)
local map=workspace.Map
for _,o in {map.FarmStoreBooths.BUYBooth,map.FarmStoreBooths.SELLBooth,map.TomsBakery,map.BackpackUpgradeStation,map.ChristmasEventDecor.SantaEventHouse,map.FountainModel,map.CatFusionMachine,map.TradingBooth} do
 add("Shops",o.Name,function()return o:Clone()end,14)
end
for _,k in list(map) do if k:find("^NPC_") or k=="Bacon Lily" or k=="BaconBob" or k=="Sir Yellow Man" then
 add("NPCs",k,function()return map[k]:Clone()end,9)
end end
for _,k in list(rs.CropStageModels) do for i=1,7 do
 add("Growth",k.."_"..i,function()return rs.CropStageModels[k]["Stage_"..i]:Clone()end,22)
end end
local pg=game.Players.LocalPlayer.PlayerGui
if pg:FindFirstChild("Atlas") then pg.Atlas:Destroy() end
local gui=Instance.new("ScreenGui")
gui.Name="Atlas" gui.IgnoreGuiInset=true gui.ScreenInsets=Enum.ScreenInsets.None gui.DisplayOrder=2000 gui.Parent=pg
local backdrop=Instance.new("Frame") backdrop.Size=UDim2.fromScale(1,1) backdrop.BorderSizePixel=0 backdrop.Parent=gui
local current=0
local V=Vector3.new
_G.atlasPage=function(page,bg)
 backdrop.BackgroundColor3=Color3.new(bg,bg,bg)
 if page==current then return current end
 backdrop:ClearAllChildren()
 for i=0,3 do
  local idx=(page-1)*4+i+1
  if not create[idx] then break end
  local entry=entries[idx]
  local o=create[idx]()
  if not o:IsA("Model") then local f=Instance.new("Model") o.Parent=f o=f end
  local frame=Instance.new("ViewportFrame")
  frame.BackgroundTransparency=1 frame.Size=UDim2.fromScale(.5,.5)
  frame.Position=UDim2.fromScale((i%2)*.5,math.floor(i/2)*.5)
  frame.Ambient=Color3.fromRGB(190,192,210) frame.LightColor=Color3.fromRGB(255,244,227)
  frame.LightDirection=V(.45,-.85,.65) frame.Parent=backdrop
  local camera=Instance.new("Camera") camera.FieldOfView=24 camera.Parent=frame frame.CurrentCamera=camera
  local world=Instance.new("WorldModel") world.Parent=frame
  for _,p in o:GetDescendants() do if p:IsA("BasePart") then p.Anchored=true elseif p:IsA("BaseScript") then p:Destroy() end end
  o.Parent=world
  local cf,size=o:GetBoundingBox()
  local angle=math.rad(entry.angle)
  local head=o:FindFirstChild("Head") or o:FindFirstChild("HumanoidRootPart")
  if entry.folder=="NPCs" and head then local d=head.CFrame.LookVector angle+=math.atan2(d.X,-d.Z) end
  if entry.name=="BUYBooth" or entry.name=="SELLBooth" or entry.name=="SantaEventHouse" or entry.name=="TradingBooth" then angle+=math.pi end
  local dir=V(math.sin(angle),if entry.folder=="Growth" then .42 else .22,-math.cos(angle)).Unit
  local axes=CFrame.lookAt(Vector3.zero,-dir)
  local lo,hi=V(1e7,1e7,1e7),V(-1e7,-1e7,-1e7)
  for _,p in o:GetDescendants() do if p:IsA("BasePart") and p.Transparency<.99 then
   for x=-1,1,2 do for y=-1,1,2 do for z=-1,1,2 do
    local pt=axes:PointToObjectSpace(p.CFrame*(p.Size*V(x,y,z)*.5))
    lo=lo:Min(pt) hi=hi:Max(pt)
   end end end
  end end
  local mid=axes*((lo+hi)*.5)
  local span=hi-lo
  local distance=math.max(span.X,span.Y)*.545/math.tan(math.rad(12))+span.Z*.29
  camera.CFrame=CFrame.lookAt(mid+dir*distance,mid)
 end
 current=page
 return current
end
_G.atlasNames=game.HttpService:JSONEncode(entries)
return #entries
