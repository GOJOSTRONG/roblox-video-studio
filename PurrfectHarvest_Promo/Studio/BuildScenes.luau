--!strict
-- Command Bar installer for the isolated recording place. No remotes or save data.
assert(game:GetService("RunService"):IsStudio() and game.PlaceId == 0, "Open the local filming place")
local rs = game:GetService("ReplicatedStorage")
local shared = rs:WaitForChild("SharedModules") :: any
local cat = require(shared.CatModelBuilder)
local items = require(shared.ItemModelBuilder)
local map = workspace:WaitForChild("Map") :: any
local V, C, look = Vector3.new, CFrame.new, CFrame.lookAt
local function folder(parent: Instance, name: string): Folder
 local f = Instance.new("Folder")
 f.Name = name
 f.Parent = parent
 return f
end
local root = folder(rs, "ScenesDraft")
local bank = folder(rs, "PropsDraft")
local function mark(parent: Instance, name: string, frame: CFrame): Part
 local p = Instance.new("Part")
 p.Name=name
 p.Anchored=true
 p.CanCollide=false
 p.CanTouch=false
 p.CanQuery=false
 p.CastShadow=false
 p.Transparency=1
 p.Size=V(.15,.15,.15)
 p.CFrame=frame
 p.Parent=parent
 return p
end
local function link(parent: Instance, name: string, obj: Instance)
 local ref=Instance.new("ObjectValue")
 ref.Name=name
 ref.Value=obj
 ref.Parent=parent
end
local function shot(name: string, p: Vector3,q: Vector3,a: Vector3,b: Vector3,fov: number,landmark: Instance): Folder
 local f=folder(root,name)
 f:SetAttribute("Duration",3)
 f:SetAttribute("FieldOfView",fov)
 f:SetAttribute("Easing","Sine")
 mark(f,"CameraStart",look(p,a))
 mark(f,"CameraEnd",look(q,b))
 mark(f,"CameraTarget",C(b))
 local assets=folder(f,"SceneAssets")
 link(assets,"Location",landmark)
 local props=folder(bank,name)
 link(assets,"Props",props)
 for _,k in {"Animations","Effects","Audio"} do folder(f,k) end
 return props
end
local function put(f: Folder, model: Model, name: string, pos: Vector3, size: number, yaw: number?): Model
 model.Name=name
 for _,p in model:GetDescendants() do
  if p:IsA("BasePart") then p.Anchored=true p.CanCollide=false p.CanTouch=false p.CanQuery=false
  elseif p:IsA("BillboardGui") then p.Enabled=false end
 end
 model:ScaleTo(model:GetScale()*size/model:GetExtentsSize().Y)
 local cf, ext=model:GetBoundingBox()
 local origin=model:GetPivot()
 local base=origin:PointToObjectSpace(cf.Position)-V(0,ext.Y/2,0)
 model:PivotTo(C(pos)*CFrame.Angles(0,math.rad(yaw or 0),0)*C(-base))
 model.Parent=f
 return model
end
local function kitten(f: Folder,breed: string,pos: Vector3,h: number,angle: number,mut: string?): Model
 local model=cat.build(breed,"Kitten",{},mut or "Normal")
 model:SetAttribute("Breed",breed)
 model:SetAttribute("FilmMutation",mut or "Normal")
 return put(f,model,breed,pos,h,angle)
end
local function burst(f: Folder,pos: Vector3,count: number)
 local host=mark(f,"Confetti",C(pos))
 local fx=Instance.new("ParticleEmitter")
 fx.Name="StarDust"
 fx.Texture="rbxasset://textures/particles/sparkles_main.dds"
 fx.Color=ColorSequence.new(Color3.fromRGB(255,248,152),Color3.fromRGB(255,140,75))
 fx.LightEmission=.7
 fx.Enabled=false
 fx.Speed=NumberRange.new(2,5)
 fx.SpreadAngle=Vector2.new(160,160)
 fx.Lifetime=NumberRange.new(.55,1.1)
 fx.Size=NumberSequence.new(.36,0)
 fx:SetAttribute("EmitCount",count)
 fx:SetAttribute("Delay",if f.Name=="Scene01_FirstHatch" then 1.35 else .28)
 fx.Parent=host
end
local lotus=map.FountainModel
local center=V(0,2.13,-16)
local s=shot("Scene01_FirstHatch",V(-.86,3.72,-21),V(.32,3.41,-20.4),V(0,3.32,-16),V(0,3.42,-16.4),52,lotus)
put(s,rs.EggTierAssets.EggTier1_Meadow:Clone(),"MeadowEgg",center,2.12)
kitten(s,"Tabby",center,2.36,0)
burst(s,center+V(0,1,0),55)
shot("Scene02_Village",V(-22,46,-52),V(5,12,-27),V(0,4,-5),V(0,6,-4),58,lotus)
local function garden(f: Folder,grow: boolean)
 for i=-2,2 do
  for j=0,3 do
   local crop=if j==3 then "Apple" elseif math.abs(i)==2 or j==2 then "Strawberry" else "Wheat"
   local size=if crop=="Apple" then 6.2 elseif crop=="Wheat" then 2.3 else 1.45
   local pos=V(i*2.9,2.15,-22+j*3.2)
   if crop=="Apple" and i%2~=0 then continue end
   local soil=Instance.new("Part")
   soil.Name="GardenSoil" soil.Material=Enum.Material.Ground soil.Color=Color3.fromRGB(116,68,45)
   soil.Anchored=true soil.CanCollide=false soil.Size=V(2.8,.18,3.1) soil.Position=pos soil.Parent=f
   for k=if grow then 1 else 7,7 do
    local model=(rs.CropStageModels:FindFirstChild(crop)::any)["Stage_"..k]:Clone()
    model:SetAttribute("Stage",k)
    model:SetAttribute("Plot",i.."_"..j)
    put(f,model,crop.."_"..i.."_"..j.."_"..k,pos+V(0,.09,0),size*({.09,.18,.31,.5,.7,.87,1})[k],i*11)
   end
  end
 end
end
s=shot("Scene03_GardenGrowth",V(-2,4.1,-30),V(1.2,4.85,-26.9),V(0,2.6,-20),V(0,4.2,-19),58,lotus)
garden(s,true)
s=shot("Scene04_Harvest",V(-1.5,5.7,-26.5),V(.6,4.9,-26.7),V(0,3.65,-22),V(0,4,-21.8),57,lotus)
garden(s,false)
put(s,items.build("crop_wheat",{}),"Harvest",V(0,3.3,-22),1.45)
burst(s,V(0,4.2,-22),22)
s=shot("Scene05_Bakery",V(-62,9,-10),V(-68,6.25,-3),V(-69,8,16),V(-69,6.35,13),60,map.TomsBakery)
link((root::any).Scene05_Bakery.SceneAssets,"Baker",map["NPC_Baker Tom"])
put(s,items.build("food_meadow_kibble",{}),"Bowl",V(-69,3.2,10),1.15)
s=shot("Scene06_Feeding",V(-3.1,4.05,-20.7),V(-1.7,3.38,-20.6),V(0,3.06,-16.7),V(0,3.15,-16.85),50,lotus)
kitten(s,"Tabby",center,2.4,12)
put(s,items.build("food_meadow_kibble",{}),"Bowl",center+V(-.3,0,-1.65),.67)
s=shot("Scene07_PurrfectPats",V(.4,4,-21),V(-.4,3.78,-20.5),V(0,3.7,-16.6),V(0,3.74,-16.6),53,lotus)
kitten(s,"Tabby",center,2.48,0)
burst(s,center+V(0,2.0,0),17)
s=shot("Scene08_CatCollection",V(-.65,3.65,-21.8),V(.7,3.4,-21.6),V(0,3.48,-16),V(0,3.48,-16),55,lotus)
for i,breed in {"Calico","Wizard","RoyalKing","Tabby","Rainbow"} do
 local c=kitten(s,breed,center,2.6,0,if i==4 then "Golden" else "Normal")
 c:SetAttribute("Slot",i)
end
s=shot("Scene09_FairyGrove",V(1,503.35,-23),V(-2,502.55,-24),V(0,504.8,-16),V(0,507.4,-15),69,lotus)
local grove=center+V(0,500,0)
kitten(s,"Rainbow",grove,3,0)
local grass=Instance.new("Part")
grass.Name="SkyMeadow" grass.Size=V(30,2,17) grass.Position=grove+V(0,-1,4)
grass.Anchored=true grass.Material=Enum.Material.Grass grass.Color=Color3.fromRGB(58,141,109) grass.Parent=s
for i=-3,3 do
 if i~=0 then
  put(s,rs.CropStageModels.Starfruit.Stage_7:Clone(),"Starlight"..i,grove+V(i*2.9,0,math.abs(i)*.7),2.3+math.abs(i)*.6,21*i)
 end
end
burst(s,grove+V(0,2,0),35)
s=shot("Scene10_HeroEnding",V(.25,3.62,-21.7),V(0,4.9,-25),V(0,3.55,-16),V(0,4.7,-16),54,lotus)
kitten(s,"Tabby",center+V(0,0,-.55),2.6,0)
kitten(s,"Calico",center+V(-1.56,0,.9),2.35,-12)
kitten(s,"Wizard",center+V(1.54,0,1),2.6,12)
for _,spec in {{workspace,root,"MontageScenes"},{rs,bank,"MontageProps"}} do
 local parent,new,name=spec[1]::any,spec[2]::any,spec[3]::any
 local old=parent:FindFirstChild(name)
 if old then assert(old:GetAttribute("FilmGenerated"),"Refusing to replace a custom scene") old:Destroy() end
 new.Name=name new:SetAttribute("FilmGenerated",true) new.Parent=parent
end
return root
