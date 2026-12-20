--!strict
-- Run in the Command Bar. Requiring this as a module also returns the rows.
local root=workspace:FindFirstChild("MontageScenes")
assert(root,"Workspace.MontageScenes is missing")
local fields: {[string]:string}={MeshPart="MeshId",ParticleEmitter="Texture",Animation="AnimationId",Sound="SoundId",AudioPlayer="Asset",Beam="Texture",Trail="Texture",ImageLabel="Image",ImageButton="Image",Decal="Texture",Texture="Texture",SpecialMesh="MeshId",Model=""}
local result: {any}={}
local scenes=root:GetChildren()
table.sort(scenes,function(a,b) return (tonumber(a.Name:match("%d+")) or math.huge)<(tonumber(b.Name:match("%d+")) or math.huge) end)
for _,scene in scenes do
 if not scene:IsA("Folder") then continue end
 local seen: {[Instance]:boolean}={}
 local entries: {[string]:any}={}
 local function add(o: Instance,kind: string,id: string)
  local path=o:GetFullName()
  local key=kind.."|"..(if id~="" and kind~="ParticleEmitter" then id else path.."|"..id)
  if not entries[key] then entries[key]={scene=scene.Name,category=kind,name=o.Name,id=id,path=path,count=0} end
  entries[key].count+=1
 end
 local function scan(o: any)
  if seen[o] then return end
  seen[o]=true
  if o:IsA("ObjectValue") then
   if o.Value then scan(o.Value) else add(o,"MissingReference","") end
  end
  local field=fields[o.ClassName]
  if field then add(o,o.ClassName,if field=="" then "" else tostring(o[field])) end
  if o:IsA("MeshPart") and o.TextureID~="" then add(o,"MeshTexture",o.TextureID) end
  if o:IsA("SpecialMesh") and o.TextureId~="" then add(o,"MeshTexture",o.TextureId) end
  if o:IsA("SurfaceAppearance") then
   for _,name in {"ColorMap","NormalMap","RoughnessMap","MetalnessMap"} do
    if o[name]~="" then add(o,name,o[name]) end
   end
  end
  for _,child in o:GetChildren() do scan(child) end
 end
 scan(scene)
 local keys={}
 for k in entries do table.insert(keys,k) end
 table.sort(keys)
 print("=== "..scene.Name.." ===")
 local last=""
 for _,key in keys do
  local row=entries[key]
  if last~=row.category then last=row.category print("["..last.."]") end
  print(string.format("  %s  %s  x%d  %s",row.name,row.id,row.count,row.path))
  table.insert(result,row)
 end
end
return result
