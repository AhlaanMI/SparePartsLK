const fs = require("fs");
const path = require("path");

const baseDir = "c:\\Users\\HP\\Desktop\\parts\\frontend";
const dir = path.join(baseDir, "app", "product", "[id]");
const file = path.join(dir, "page.js");

const content = `"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { fetchProductById } from "@/features/products/productSlice";
import { addToCart } from "@/features/cart/cartSlice";
import Spinner from "@/components/ui/Spinner";
import { ShoppingCart, ArrowLeft, Car, Tag, Package } from "lucide-react";
import toast from "react-hot-toast";

export default function ProductDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const router = useRouter();
  const { selectedProduct: product, isLoading } = useSelector((state) => state.products);

  useEffect(() => {
    if (id) dispatch(fetchProductById(id));
  }, [dispatch, id]);

  const handleAddToCart = () => {
    dispatch(addToCart({ ...product, quantity: 1 }));
    toast.success("Added to cart!");
  };

  if (isLoading) return <Spinner size="lg" />;
  if (!product) return <div className="text-center py-20 text-gray-500">Product not found</div>;

  const imageUrl = product.images?.[0]?.url || "/placeholder.jpg";

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 hover:text-red-600 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Images */}
        <div>
          <div className="relative h-96 rounded-2xl overflow-hidden bg-gray-100">
            <Image src={imageUrl} alt={product.name} fill className="object-cover" />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-3 mt-3">
              {product.images.map((img, i) => (
                <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border-2 border-gray-200 cursor-pointer">
                  <Image src={img.url} alt={\`img-\${i}\`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-red-100 text-red-600 text-xs font-medium px-3 py-1 rounded-full">
              {product.category?.name || "General"}
            </span>
            {product.stock === 0 && (
              <span className="bg-red-600 text-white text-xs font-medium px-3 py-1 rounded-full">Out of Stock</span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-gray-800">{product.name}</h1>
          <p className="text-4xl font-bold text-red-600 mt-4">LKR {product.price?.toLocaleString()}</p>

          {(product.vehicleBrand || product.vehicleModel) && (
            <div className="flex items-center gap-2 mt-4 text-blue-700 bg-blue-50 px-4 py-2 rounded-lg">
              <Car size={18} />
              <span className="font-medium">{product.vehicleBrand} {product.vehicleModel} {product.vehicleYear}</span>
            </div>
          )}

          <div className="mt-4 flex items-center gap-4 text-gray-600">
            <div className="flex items-center gap-1">
              <Package size={16} />
              <span className="text-sm">{product.stock > 0 ? \`\${product.stock} in stock\` : "Out of stock"}</span>
            </div>
            {product.partNumber && (
              <div className="flex items-center gap-1">
                <Tag size={16} />
                <span className="text-sm">Part #: {product.partNumber}</span>
              </div>
            )}
          </div>

          {product.description && (
            <div className="mt-6">
              <h3 className="font-semibold text-gray-800 mb-2">Description</h3>
              <p className="text-gray-600 leading-relaxed">{product.description}</p>
            </div>
          )}

          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="mt-8 w-full bg-red-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-3"
          >
            <ShoppingCart size={22} /> Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}`;

// Create directory
fs.mkdirSync(dir, { recursive: true });

// Create file
fs.writeFileSync(file, content);

console.log("✓ Directory created: " + dir);
console.log("✓ File created: " + file);
