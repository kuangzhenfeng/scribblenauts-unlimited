"""在项目根目录用 Blender 后台运行，导出经营模式造物库。"""

import sys
from importlib import import_module
from pathlib import Path

import bpy

scripts = Path(__file__).resolve().parent
output = scripts.parent / 'public/assets/garden/figures.glb'
output.parent.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(scripts))
sys.dont_write_bytecode = True
bpy.ops.wm.read_factory_settings(use_empty=True)

categories = (
    'farm',
    'wildlife',
    'birds',
    'aquatic',
    'insects',
    'people',
    'garden',
    'kitchen',
    'elements',
    'house',
    'wear',
    'architecture',
    'vehicles',
    'tools',
    'props',
    'ornaments',
)
for category in categories:
    collection = bpy.data.collections.new(category)
    bpy.context.scene.collection.children.link(collection)
    layer = bpy.context.view_layer
    layer.active_layer_collection = layer.layer_collection.children[category]
    import_module('garden_models.' + category)

bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', export_yup=True, export_extras=True,
                          export_attributes=True)
print(f'Exported {len(bpy.data.objects)} individual models')
